import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppData,
  ArchiveEdition,
  Category,
  CircleProfile,
  EditorialTone,
  GallerySlide,
  Member,
  RankedMember,
} from '../types';
import { repository, sanitizeImageUrl } from '../services/storage';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function computeRankedList(
  members: Member[],
  scores: Record<string, number>,
  previousRanks: Record<string, number> = {}
): RankedMember[] {
  const sorted = [...members]
    .map((m) => ({
      ...m,
      score: scores[m.id] ?? 0,
      rank: 0,
      rankDelta: 0,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.name.localeCompare(b.name, 'id');
    });

  sorted.forEach((m, idx) => {
    const rank = idx + 1;
    m.rank = rank;
    const prev = previousRanks[m.id];
    m.rankDelta = typeof prev === 'number' && prev > 0 ? prev - rank : 0;
  });

  return sorted;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'neutral' | 'success' | 'danger';
}

export function useLeaderboardStore() {
  const [data, setData] = useState<AppData>(() => repository.load());
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    () => data.categories[0]?.id ?? ''
  );
  const [storageBytes, setStorageBytes] = useState<number>(() => repository.getStorageBytes());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: uid('toast'), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    const res = repository.save(data);
    setStorageBytes(res.bytesUsed);
    if (!res.ok && res.error) {
      showToast(res.error, 'danger');
    }
  }, [data, showToast]);

  useEffect(() => {
    if (!data.categories.some((c) => c.id === activeCategoryId)) {
      setActiveCategoryId(data.categories[0]?.id ?? '');
    }
  }, [data.categories, activeCategoryId]);

  const activeCategory = useMemo(
    () => data.categories.find((c) => c.id === activeCategoryId) ?? null,
    [data.categories, activeCategoryId]
  );

  const getRankedMembers = useCallback(
    (categoryId: string): RankedMember[] => {
      const catScores = data.scores[categoryId] ?? {};
      const prevRanks = data.previousRanks[categoryId] ?? {};
      return computeRankedList(data.members, catScores, prevRanks);
    },
    [data.members, data.scores, data.previousRanks]
  );

  const rankedMembers = useMemo(
    () => (activeCategoryId ? getRankedMembers(activeCategoryId) : []),
    [activeCategoryId, getRankedMembers]
  );

  const memberTitles = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const cat of data.categories) {
      const ranked = computeRankedList(data.members, data.scores[cat.id] ?? {});
      const leader = ranked[0];
      if (leader && leader.score > 0) {
        map[leader.id] = [...(map[leader.id] ?? []), cat.name];
      }
    }
    return map;
  }, [data.categories, data.members, data.scores]);

  const saveCategoryScores = useCallback(
    (categoryId: string, nextScores: Record<string, number>, updateNote?: string) => {
      setData((prev) => {
        const currentRanked = computeRankedList(
          prev.members,
          prev.scores[categoryId] ?? {}
        );
        const snapshotRanks: Record<string, number> = {};
        for (const m of currentRanked) {
          snapshotRanks[m.id] = m.rank;
        }

        const sanitized: Record<string, number> = {};
        for (const m of prev.members) {
          const val = Number(nextScores[m.id] ?? 0);
          sanitized[m.id] = Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
        }

        return {
          ...prev,
          categories:
            typeof updateNote === 'string'
              ? prev.categories.map((c) =>
                  c.id === categoryId ? { ...c, updateNote: updateNote.trim() } : c
                )
              : prev.categories,
          scores: {
            ...prev.scores,
            [categoryId]: sanitized,
          },
          previousRanks: {
            ...prev.previousRanks,
            [categoryId]: snapshotRanks,
          },
          lastUpdated: new Date().toISOString(),
        };
      });
      showToast('Peringkat & skor resmi berhasil diperbarui', 'success');
    },
    [showToast]
  );

  /** Admin: Snapshot current category ranking into Periode Archive */
  const archiveCategorySnapshot = useCallback(
    (categoryId: string, customLabel?: string) => {
      setData((prev) => {
        const cat = prev.categories.find((c) => c.id === categoryId);
        if (!cat) return prev;
        const ranked = computeRankedList(prev.members, prev.scores[categoryId] ?? {});
        const edition: ArchiveEdition = {
          id: uid('arc'),
          categoryId: cat.id,
          categoryName: cat.name,
          label: customLabel?.trim() || cat.updateNote || 'Arsip Periode',
          savedAt: new Date().toISOString(),
          topEntries: ranked.slice(0, 3).map((r) => ({
            memberId: r.id,
            name: r.name,
            nickname: r.nickname,
            avatarUrl: r.avatarUrl,
            score: r.score,
            rank: r.rank,
          })),
        };
        return {
          ...prev,
          archives: [edition, ...prev.archives],
          lastUpdated: new Date().toISOString(),
        };
      });
      showToast('Periode berhasil disimpan ke Arsip Klasemen', 'success');
    },
    [showToast]
  );

  const deleteArchiveEdition = useCallback(
    (archiveId: string) => {
      setData((prev) => ({
        ...prev,
        archives: prev.archives.filter((a) => a.id !== archiveId),
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Arsip periode dihapus', 'danger');
    },
    [showToast]
  );

  /** Admin: Gallery Slide CRUD */
  const addGallerySlide = useCallback(
    (payload: Omit<GallerySlide, 'id' | 'createdAt'>) => {
      const slide: GallerySlide = {
        ...payload,
        imageUrl: sanitizeImageUrl(payload.imageUrl) || '/hero-collage.jpg',
        id: uid('slide'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        gallery: [...prev.gallery, slide],
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Slide foto kebersamaan ditambahkan', 'success');
    },
    [showToast]
  );

  const updateGallerySlide = useCallback(
    (id: string, payload: Partial<Omit<GallerySlide, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        gallery: prev.gallery.map((s) =>
          s.id === id
            ? {
                ...s,
                ...payload,
                imageUrl:
                  payload.imageUrl !== undefined
                    ? sanitizeImageUrl(payload.imageUrl) || s.imageUrl
                    : s.imageUrl,
              }
            : s
        ),
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Slide galeri diperbarui', 'success');
    },
    [showToast]
  );

  const deleteGallerySlide = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        gallery: prev.gallery.filter((s) => s.id !== id),
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Slide galeri dihapus', 'danger');
    },
    [showToast]
  );

  const moveGallerySlide = useCallback((index: number, direction: -1 | 1) => {
    setData((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.gallery.length) return prev;
      const next = [...prev.gallery];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return {
        ...prev,
        gallery: next,
        lastUpdated: new Date().toISOString(),
      };
    });
  }, []);

  const updateCircleProfile = useCallback(
    (payload: Partial<CircleProfile>) => {
      setData((prev) => ({
        ...prev,
        circle: {
          ...prev.circle,
          ...payload,
          coverImageUrl:
            payload.coverImageUrl !== undefined
              ? sanitizeImageUrl(payload.coverImageUrl)
              : prev.circle.coverImageUrl,
        },
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Profil circle diperbarui', 'success');
    },
    [showToast]
  );

  const updateAdminCredentials = useCallback(
    (nextEmail: string, nextPassword: string) => {
      const email = nextEmail.trim();
      const password = nextPassword.trim();
      if (!email || !password) return;
      setData((prev) => ({
        ...prev,
        adminEmail: email,
        adminPassword: password,
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Email & password admin diperbarui', 'success');
    },
    [showToast]
  );

  const addCategory = useCallback(
    (payload: Omit<Category, 'id' | 'createdAt'>) => {
      const id = uid('cat');
      const newCategory: Category = {
        ...payload,
        id,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const initialScores: Record<string, number> = {};
        prev.members.forEach((m, idx) => {
          initialScores[m.id] = Math.max(10, (prev.members.length - idx) * 8);
        });
        return {
          ...prev,
          categories: [...prev.categories, newCategory],
          scores: { ...prev.scores, [id]: initialScores },
          previousRanks: { ...prev.previousRanks, [id]: {} },
          lastUpdated: new Date().toISOString(),
        };
      });
      setActiveCategoryId(id);
      showToast(`Kategori "${payload.name}" ditambahkan`, 'success');
    },
    [showToast]
  );

  const updateCategory = useCallback(
    (id: string, payload: Partial<Omit<Category, 'id' | 'createdAt'>>) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...payload } : c)),
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Kategori diperbarui', 'success');
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setData((prev) => {
        if (prev.categories.length <= 1) return prev;
        const nextScores = { ...prev.scores };
        const nextPrev = { ...prev.previousRanks };
        delete nextScores[id];
        delete nextPrev[id];
        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
          scores: nextScores,
          previousRanks: nextPrev,
          lastUpdated: new Date().toISOString(),
        };
      });
      showToast('Kategori dihapus', 'danger');
    },
    [showToast]
  );

  const addMember = useCallback(
    (payload: {
      name: string;
      nickname: string;
      role: string;
      bio: string;
      instagram: string;
      avatarUrl: string;
      tone: EditorialTone;
    }) => {
      const id = uid('mem');
      const newMember: Member = {
        ...payload,
        avatarUrl: sanitizeImageUrl(payload.avatarUrl),
        id,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const nextScores = { ...prev.scores };
        for (const cat of prev.categories) {
          nextScores[cat.id] = { ...(nextScores[cat.id] ?? {}), [id]: 0 };
        }
        return {
          ...prev,
          members: [...prev.members, newMember],
          scores: nextScores,
          lastUpdated: new Date().toISOString(),
        };
      });
      showToast(`${payload.nickname || payload.name} ditambahkan`, 'success');
    },
    [showToast]
  );

  const updateMember = useCallback(
    (
      id: string,
      payload: Partial<
        Pick<Member, 'name' | 'nickname' | 'role' | 'bio' | 'instagram' | 'avatarUrl' | 'tone'>
      >
    ) => {
      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === id
            ? {
                ...m,
                ...payload,
                avatarUrl:
                  payload.avatarUrl !== undefined
                    ? sanitizeImageUrl(payload.avatarUrl)
                    : m.avatarUrl,
              }
            : m
        ),
        lastUpdated: new Date().toISOString(),
      }));
      showToast('Data warga diperbarui', 'success');
    },
    [showToast]
  );

  const deleteMember = useCallback(
    (id: string) => {
      const target = data.members.find((m) => m.id === id);
      setData((prev) => {
        const nextScores: AppData['scores'] = {};
        const nextPrev: AppData['previousRanks'] = {};
        for (const cat of prev.categories) {
          const sCopy = { ...(prev.scores[cat.id] ?? {}) };
          const pCopy = { ...(prev.previousRanks[cat.id] ?? {}) };
          delete sCopy[id];
          delete pCopy[id];
          nextScores[cat.id] = sCopy;
          nextPrev[cat.id] = pCopy;
        }
        return {
          ...prev,
          members: prev.members.filter((m) => m.id !== id),
          scores: nextScores,
          previousRanks: nextPrev,
          lastUpdated: new Date().toISOString(),
        };
      });
      showToast(`${target?.nickname ?? 'Warga'} dihapus`, 'danger');
    },
    [data.members, showToast]
  );

  const importAppData = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppData>;
        if (
          !parsed.circle ||
          !Array.isArray(parsed.members) ||
          !Array.isArray(parsed.categories) ||
          !parsed.scores
        ) {
          showToast('Format file backup tidak valid', 'danger');
          return false;
        }
        setData((prev) => ({
          ...prev,
          ...parsed,
          circle: { ...prev.circle, ...parsed.circle },
          gallery: Array.isArray(parsed.gallery) ? parsed.gallery : prev.gallery,
          archives: Array.isArray(parsed.archives) ? parsed.archives : prev.archives,
          previousRanks: parsed.previousRanks ?? {},
          adminEmail: parsed.adminEmail ?? prev.adminEmail,
          adminPassword: parsed.adminPassword ?? prev.adminPassword,
          lastUpdated: new Date().toISOString(),
        }));
        showToast('Data backup berhasil dimuat', 'success');
        return true;
      } catch {
        showToast('Gagal membaca file JSON backup', 'danger');
        return false;
      }
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = repository.reset();
    setData(fresh);
    setActiveCategoryId(fresh.categories[0]?.id ?? '');
    showToast('Data direset ke setelan awal 10 warga', 'neutral');
  }, [showToast]);

  return {
    data,
    circle: data.circle,
    gallery: data.gallery,
    members: data.members,
    categories: data.categories,
    archives: data.archives,
    activeCategoryId,
    activeCategory,
    rankedMembers,
    memberTitles,
    storageBytes,
    toast,
    setActiveCategoryId,
    getRankedMembers,
    saveCategoryScores,
    archiveCategorySnapshot,
    deleteArchiveEdition,
    addGallerySlide,
    updateGallerySlide,
    deleteGallerySlide,
    moveGallerySlide,
    updateCircleProfile,
    updateAdminCredentials,
    addCategory,
    updateCategory,
    deleteCategory,
    addMember,
    updateMember,
    deleteMember,
    importAppData,
    resetAllData,
    showToast,
  };
}
