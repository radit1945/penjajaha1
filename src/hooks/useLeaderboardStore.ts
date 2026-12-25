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
import { createSeedData } from '../data/seed';
import { blobToDataUrl, repository, sanitizeImageUrl } from '../services/storage';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  deleteArchiveCloud,
  deleteCategoryCloud,
  deleteGallerySlideCloud,
  deleteMemberCloud,
  fetchCloudData,
  insertArchiveCloud,
  reorderCategoriesCloud,
  reorderGallerySlidesCloud,
  replaceAllCloudData,
  updateCloudAdminPassword,
  uploadCloudBlob,
  uploadCloudImage,
  upsertCategoryCloud,
  upsertCategoryScoresCloud,
  upsertCircleCloud,
  upsertGallerySlideCloud,
  upsertMemberCloud,
} from '../services/supabaseRepo';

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
  const [cloudReady, setCloudReady] = useState<boolean>(!isSupabaseConfigured);
  const [cloudNeedsSeed, setCloudNeedsSeed] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const dataRef = useRef<AppData>(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: uid('toast'), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  /** Load live cloud data from Supabase on startup */
  const refreshFromCloud = useCallback(
    async (silent = true) => {
      if (!isSupabaseConfigured) return;
      setIsSyncing(true);
      try {
        const res = await fetchCloudData();
        setCloudNeedsSeed(res.isEmptyDatabase);
        if (!res.isEmptyDatabase) {
          setData(res.data);
          repository.save(res.data);
        }
        if (!silent) {
          showToast('Data terbaru berhasil disinkronkan dari cloud', 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal terhubung ke Supabase';
        console.error('Supabase fetch error:', msg);
        if (!silent) {
          showToast(`Gagal sinkron cloud: ${msg}`, 'danger');
        }
      } finally {
        setCloudReady(true);
        setIsSyncing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void refreshFromCloud(true);
  }, [refreshFromCloud]);

  // Persist local warm cache when in local mode (or mirror cloud data)
  useEffect(() => {
    if (!isSupabaseConfigured) {
      const res = repository.save(data);
      setStorageBytes(res.bytesUsed);
      if (!res.ok && res.error) {
        showToast(res.error, 'danger');
      }
    } else {
      setStorageBytes(repository.getStorageBytes());
    }
  }, [data, showToast]);

  useEffect(() => {
    if (!data.categories.some((c) => c.id === activeCategoryId)) {
      setActiveCategoryId(data.categories[0]?.id ?? '');
    }
  }, [data.categories, activeCategoryId]);

  /** Called right after Admin logs in: seeds empty Supabase DB automatically */
  const ensureCloudSeeded = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const check = await fetchCloudData();
      if (check.isEmptyDatabase) {
        setIsSyncing(true);
        const seed = createSeedData();
        await replaceAllCloudData(seed);
        setData(seed);
        setCloudNeedsSeed(false);
        showToast('Database cloud kosong — 10 warga & 6 kategori otomatis diisi!', 'success');
      } else {
        setData(check.data);
        setCloudNeedsSeed(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal seed database cloud';
      showToast(`Gagal sinkronisasi awal: ${msg}`, 'danger');
    } finally {
      setIsSyncing(false);
    }
  }, [showToast]);

  const runCloudWrite = useCallback(
    async (task: () => Promise<void>, successMessage?: string) => {
      if (!isSupabaseConfigured) {
        if (successMessage) showToast(successMessage, 'success');
        return;
      }
      setIsSyncing(true);
      try {
        await task();
        if (successMessage) showToast(successMessage, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan ke cloud';
        showToast(`Gagal simpan ke Supabase: ${msg}`, 'danger');
        await refreshFromCloud(true);
      } finally {
        setIsSyncing(false);
      }
    },
    [refreshFromCloud, showToast]
  );

  /** Upload photo to Supabase Storage bucket `media` (or local WebP fallback) */
  const uploadMedia = useCallback(
    async (
      file: File,
      folder: 'avatars' | 'gallery' | 'cover',
      options?: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' }
    ): Promise<string> => {
      if (isSupabaseConfigured) {
        return uploadCloudImage(file, folder, options);
      }
      return repository.uploadImage(file, options);
    },
    []
  );

  /** Upload already-cropped WebP Blob directly to Supabase Storage (or Data URL fallback) */
  const uploadPreparedMedia = useCallback(
    async (blob: Blob, folder: 'avatars' | 'gallery' | 'cover'): Promise<string> => {
      if (isSupabaseConfigured) {
        return uploadCloudBlob(blob, folder);
      }
      return blobToDataUrl(blob);
    },
    []
  );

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
      const current = dataRef.current;
      const currentRanked = computeRankedList(
        current.members,
        current.scores[categoryId] ?? {}
      );
      const snapshotRanks: Record<string, number> = {};
      for (const m of currentRanked) {
        snapshotRanks[m.id] = m.rank;
      }

      const sanitized: Record<string, number> = {};
      for (const m of current.members) {
        const val = Number(nextScores[m.id] ?? 0);
        sanitized[m.id] = Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
      }

      setData((prev) => ({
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
      }));

      void runCloudWrite(
        () => upsertCategoryScoresCloud(categoryId, sanitized, snapshotRanks, updateNote),
        'Peringkat & skor resmi tersimpan ke cloud'
      );
    },
    [runCloudWrite]
  );

  const archiveCategorySnapshot = useCallback(
    (categoryId: string, customLabel?: string) => {
      const current = dataRef.current;
      const cat = current.categories.find((c) => c.id === categoryId);
      if (!cat) return;
      const ranked = computeRankedList(current.members, current.scores[categoryId] ?? {});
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

      setData((prev) => ({
        ...prev,
        archives: [edition, ...prev.archives],
        lastUpdated: new Date().toISOString(),
      }));

      void runCloudWrite(
        () => insertArchiveCloud(edition),
        'Periode disimpan ke Arsip Klasemen'
      );
    },
    [runCloudWrite]
  );

  const deleteArchiveEdition = useCallback(
    (archiveId: string) => {
      setData((prev) => ({
        ...prev,
        archives: prev.archives.filter((a) => a.id !== archiveId),
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => deleteArchiveCloud(archiveId), 'Arsip periode dihapus');
    },
    [runCloudWrite]
  );

  const addGallerySlide = useCallback(
    (payload: Omit<GallerySlide, 'id' | 'createdAt'>) => {
      const slide: GallerySlide = {
        ...payload,
        imageUrl: sanitizeImageUrl(payload.imageUrl) || '/hero-collage.jpg',
        id: uid('slide'),
        createdAt: new Date().toISOString(),
      };
      const sortOrder = dataRef.current.gallery.length;
      setData((prev) => ({
        ...prev,
        gallery: [...prev.gallery, slide],
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(
        () => upsertGallerySlideCloud(slide, sortOrder),
        'Slide foto kebersamaan ditambahkan'
      );
    },
    [runCloudWrite]
  );

  const updateGallerySlide = useCallback(
    (id: string, payload: Partial<Omit<GallerySlide, 'id' | 'createdAt'>>) => {
      const idx = dataRef.current.gallery.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const existing = dataRef.current.gallery[idx];
      const updated: GallerySlide = {
        ...existing,
        ...payload,
        imageUrl:
          payload.imageUrl !== undefined
            ? sanitizeImageUrl(payload.imageUrl) || existing.imageUrl
            : existing.imageUrl,
      };
      setData((prev) => ({
        ...prev,
        gallery: prev.gallery.map((s) => (s.id === id ? updated : s)),
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(
        () => upsertGallerySlideCloud(updated, idx),
        'Slide galeri diperbarui'
      );
    },
    [runCloudWrite]
  );

  const deleteGallerySlide = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        gallery: prev.gallery.filter((s) => s.id !== id),
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => deleteGallerySlideCloud(id), 'Slide galeri dihapus');
    },
    [runCloudWrite]
  );

  const moveGallerySlide = useCallback(
    (index: number, direction: -1 | 1) => {
      const currentSlides = dataRef.current.gallery;
      const target = index + direction;
      if (target < 0 || target >= currentSlides.length) return;
      const next = [...currentSlides];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      setData((prev) => ({
        ...prev,
        gallery: next,
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => reorderGallerySlidesCloud(next));
    },
    [runCloudWrite]
  );

  const updateCircleProfile = useCallback(
    (payload: Partial<CircleProfile>) => {
      const updated: CircleProfile = {
        ...dataRef.current.circle,
        ...payload,
        coverImageUrl:
          payload.coverImageUrl !== undefined
            ? sanitizeImageUrl(payload.coverImageUrl)
            : dataRef.current.circle.coverImageUrl,
      };
      setData((prev) => ({
        ...prev,
        circle: updated,
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => upsertCircleCloud(updated), 'Profil circle diperbarui');
    },
    [runCloudWrite]
  );

  const updateAdminCredentials = useCallback(
    async (nextEmail: string, nextPassword: string) => {
      if (isSupabaseConfigured) {
        const res = await updateCloudAdminPassword(nextPassword);
        if (res.ok) {
          showToast('Password admin Supabase berhasil diperbarui', 'success');
        } else {
          showToast(res.error ?? 'Gagal memperbarui password', 'danger');
        }
        return;
      }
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
      const sortOrder = dataRef.current.categories.length;
      const initialScores: Record<string, number> = {};
      dataRef.current.members.forEach((m, idx) => {
        initialScores[m.id] = Math.max(10, (dataRef.current.members.length - idx) * 8);
      });

      setData((prev) => ({
        ...prev,
        categories: [...prev.categories, newCategory],
        scores: { ...prev.scores, [id]: initialScores },
        previousRanks: { ...prev.previousRanks, [id]: {} },
        lastUpdated: new Date().toISOString(),
      }));
      setActiveCategoryId(id);

      void runCloudWrite(async () => {
        await upsertCategoryCloud(newCategory, sortOrder);
        await upsertCategoryScoresCloud(id, initialScores, {});
      }, `Kategori "${payload.name}" ditambahkan`);
    },
    [runCloudWrite]
  );

  const updateCategory = useCallback(
    (id: string, payload: Partial<Omit<Category, 'id' | 'createdAt'>>) => {
      const idx = dataRef.current.categories.findIndex((c) => c.id === id);
      if (idx === -1) return;
      const updated: Category = { ...dataRef.current.categories[idx], ...payload };
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? updated : c)),
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => upsertCategoryCloud(updated, idx), 'Kategori diperbarui');
    },
    [runCloudWrite]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      if (dataRef.current.categories.length <= 1) return;
      setData((prev) => {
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
      void runCloudWrite(() => deleteCategoryCloud(id), 'Kategori dihapus');
    },
    [runCloudWrite]
  );

  const moveCategory = useCallback(
    (index: number, direction: -1 | 1) => {
      const currentCats = dataRef.current.categories;
      const target = index + direction;
      if (target < 0 || target >= currentCats.length) return;
      const next = [...currentCats];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      setData((prev) => ({
        ...prev,
        categories: next,
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(
        () => reorderCategoriesCloud(next),
        'Urutan kategori diperbarui'
      );
    },
    [runCloudWrite]
  );

  const reorderCategories = useCallback(
    (fromIndex: number, toIndex: number) => {
      const currentCats = dataRef.current.categories;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= currentCats.length ||
        toIndex >= currentCats.length
      ) {
        return;
      }
      const next = [...currentCats];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setData((prev) => ({
        ...prev,
        categories: next,
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(
        () => reorderCategoriesCloud(next),
        'Urutan kategori diperbarui'
      );
    },
    [runCloudWrite]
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
      const sortOrder = dataRef.current.members.length;
      const catIds = dataRef.current.categories.map((c) => c.id);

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

      void runCloudWrite(async () => {
        await upsertMemberCloud(newMember, sortOrder);
        await Promise.all(
          catIds.map((catId) => upsertCategoryScoresCloud(catId, { [id]: 0 }, {}))
        );
      }, `${payload.nickname || payload.name} ditambahkan`);
    },
    [runCloudWrite]
  );

  const updateMember = useCallback(
    (
      id: string,
      payload: Partial<
        Pick<Member, 'name' | 'nickname' | 'role' | 'bio' | 'instagram' | 'avatarUrl' | 'tone'>
      >
    ) => {
      const idx = dataRef.current.members.findIndex((m) => m.id === id);
      if (idx === -1) return;
      const existing = dataRef.current.members[idx];
      const updated: Member = {
        ...existing,
        ...payload,
        avatarUrl:
          payload.avatarUrl !== undefined
            ? sanitizeImageUrl(payload.avatarUrl)
            : existing.avatarUrl,
      };
      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === id ? updated : m)),
        lastUpdated: new Date().toISOString(),
      }));
      void runCloudWrite(() => upsertMemberCloud(updated, idx), 'Data warga diperbarui');
    },
    [runCloudWrite]
  );

  const deleteMember = useCallback(
    (id: string) => {
      const target = dataRef.current.members.find((m) => m.id === id);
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
      void runCloudWrite(
        () => deleteMemberCloud(id),
        `${target?.nickname ?? 'Warga'} dihapus`
      );
    },
    [runCloudWrite]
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
        const merged: AppData = {
          ...dataRef.current,
          ...parsed,
          circle: { ...dataRef.current.circle, ...parsed.circle },
          gallery: Array.isArray(parsed.gallery) ? parsed.gallery : dataRef.current.gallery,
          archives: Array.isArray(parsed.archives)
            ? parsed.archives
            : dataRef.current.archives,
          previousRanks: parsed.previousRanks ?? {},
          adminEmail: parsed.adminEmail ?? dataRef.current.adminEmail,
          adminPassword: parsed.adminPassword ?? dataRef.current.adminPassword,
          lastUpdated: new Date().toISOString(),
        };
        setData(merged);
        void runCloudWrite(
          () => replaceAllCloudData(merged),
          'Data backup berhasil dimuat & disinkronkan'
        );
        return true;
      } catch {
        showToast('Gagal membaca file JSON backup', 'danger');
        return false;
      }
    },
    [runCloudWrite, showToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = repository.reset();
    setData(fresh);
    setActiveCategoryId(fresh.categories[0]?.id ?? '');
    void runCloudWrite(
      () => replaceAllCloudData(fresh),
      'Data direset ke setelan awal (10 warga & 6 kategori)'
    );
  }, [runCloudWrite]);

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
    cloudReady,
    cloudNeedsSeed,
    isSyncing,
    isSupabaseConfigured,
    toast,
    setActiveCategoryId,
    getRankedMembers,
    refreshFromCloud,
    ensureCloudSeeded,
    uploadMedia,
    uploadPreparedMedia,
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
    moveCategory,
    reorderCategories,
    addMember,
    updateMember,
    deleteMember,
    importAppData,
    resetAllData,
    showToast,
  };
}
