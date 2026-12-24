import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Link as LinkIcon,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppData,
  ArchiveEdition,
  Category,
  CircleProfile,
  EditorialTone,
  GallerySlide,
  Member,
} from '../types';
import { TONE_BG } from '../data/seed';
import { computeRankedList } from '../hooks/useLeaderboardStore';
import { isAdminSessionActive, setAdminSession } from '../services/storage';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  getCloudAdminSession,
  signInCloudAdmin,
  signOutCloudAdmin,
} from '../services/supabaseRepo';
import { MemberAvatar } from './MemberAvatar';

interface AdminPageProps {
  appData: AppData;
  circle: CircleProfile;
  gallery: GallerySlide[];
  members: Member[];
  categories: Category[];
  archives: ArchiveEdition[];
  scores: Record<string, Record<string, number>>;
  adminEmail: string;
  adminPassword: string;
  storageBytes: number;
  isSyncing: boolean;
  onExitToPublic: () => void;
  onRefreshCloud: () => Promise<void>;
  onEnsureCloudSeeded: () => Promise<void>;
  onUploadMedia: (
    file: File,
    folder: 'avatars' | 'gallery' | 'cover',
    options?: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' }
  ) => Promise<string>;
  onSaveCategoryScores: (
    categoryId: string,
    nextScores: Record<string, number>,
    updateNote?: string
  ) => void;
  onArchiveCategory: (categoryId: string, label?: string) => void;
  onDeleteArchive: (archiveId: string) => void;
  onAddGallerySlide: (payload: Omit<GallerySlide, 'id' | 'createdAt'>) => void;
  onUpdateGallerySlide: (
    id: string,
    payload: Partial<Omit<GallerySlide, 'id' | 'createdAt'>>
  ) => void;
  onDeleteGallerySlide: (id: string) => void;
  onMoveGallerySlide: (index: number, direction: -1 | 1) => void;
  onAddMember: (payload: {
    name: string;
    nickname: string;
    role: string;
    bio: string;
    instagram: string;
    avatarUrl: string;
    tone: EditorialTone;
  }) => void;
  onUpdateMember: (
    id: string,
    payload: Partial<
      Pick<Member, 'name' | 'nickname' | 'role' | 'bio' | 'instagram' | 'avatarUrl' | 'tone'>
    >
  ) => void;
  onDeleteMember: (id: string) => void;
  onAddCategory: (payload: Omit<Category, 'id' | 'createdAt'>) => void;
  onUpdateCategory: (id: string, payload: Partial<Omit<Category, 'id' | 'createdAt'>>) => void;
  onDeleteCategory: (id: string) => void;
  onUpdateCircle: (payload: Partial<CircleProfile>) => void;
  onUpdateCredentials: (email: string, password: string) => Promise<void>;
  onImportJson: (raw: string) => boolean;
  onResetAll: () => void;
}

type AdminTab = 'rankings' | 'gallery' | 'members' | 'categories' | 'profile';

const TONE_OPTIONS: { id: EditorialTone; label: string }[] = [
  { id: 'stone', label: 'Stone' },
  { id: 'terracotta', label: 'Warm Clay' },
  { id: 'slate', label: 'Slate' },
  { id: 'sage', label: 'Sage' },
  { id: 'ochre', label: 'Sand' },
];

export function AdminPage({
  appData,
  circle,
  gallery,
  members,
  categories,
  archives,
  scores,
  adminEmail,
  adminPassword,
  storageBytes,
  isSyncing,
  onExitToPublic,
  onRefreshCloud,
  onEnsureCloudSeeded,
  onUploadMedia,
  onSaveCategoryScores,
  onArchiveCategory,
  onDeleteArchive,
  onAddGallerySlide,
  onUpdateGallerySlide,
  onDeleteGallerySlide,
  onMoveGallerySlide,
  onAddMember,
  onUpdateMember,
  onDeleteMember,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUpdateCircle,
  onUpdateCredentials,
  onImportJson,
  onResetAll,
}: AdminPageProps) {
  const [checkingAuth, setCheckingAuth] = useState<boolean>(isSupabaseConfigured);
  const [authed, setAuthed] = useState<boolean>(() =>
    isSupabaseConfigured ? false : isAdminSessionActive()
  );
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('rankings');

  // Check existing Supabase Auth session on mount
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCheckingAuth(false);
      return;
    }

    let mounted = true;
    void getCloudAdminSession().then((ok) => {
      if (!mounted) return;
      setAuthed(ok);
      setCheckingAuth(false);
      if (ok) {
        void onEnsureCloudSeeded();
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const ok =
        (session?.user?.email?.toLowerCase() ?? '') === 'penjajaha1@gmail.com';
      setAuthed(ok);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [onEnsureCloudSeeded]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (isSupabaseConfigured) {
      setLoggingIn(true);
      const res = await signInCloudAdmin(emailInput, passInput);
      setLoggingIn(false);
      if (res.ok) {
        setAuthed(true);
        setPassInput('');
        await onEnsureCloudSeeded();
      } else {
        setLoginError(res.error ?? 'Email atau password admin salah.');
      }
      return;
    }

    const matchEmail = emailInput.trim().toLowerCase() === adminEmail.trim().toLowerCase();
    const matchPass = passInput === adminPassword;
    if (matchEmail && matchPass) {
      setAdminSession(true);
      setAuthed(true);
      setPassInput('');
    } else {
      setLoginError('Email atau password admin salah.');
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutCloudAdmin();
    } else {
      setAdminSession(false);
    }
    setAuthed(false);
    setPassInput('');
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F4F0] text-sm text-[#666660]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F4F0] px-4 py-12">
        <div className="w-full max-w-sm rounded-3xl border border-[#E4E4DE] bg-white p-7 shadow-[0_18px_40px_-24px_rgba(24,24,22,0.18)]">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {circle.logoUrl && (
                <img
                  src={circle.logoUrl}
                  alt={circle.name}
                  className="h-9 w-9 object-contain"
                />
              )}
              <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#777770] uppercase">
                {isSupabaseConfigured ? 'Cloud Admin' : 'Admin Access'}
              </span>
            </div>
            <KeyRound className="h-4 w-4 text-[#777770]" />
          </div>

          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
            Login Admin {circle.name}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#666660]">
            Masuk menggunakan akun email &amp; password admin untuk mengelola warga, galeri, kategori, dan peringkat resmi.
          </p>

          <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#3C3C38]">
                Email Admin
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={emailInput}
                onChange={(e) => {
                  setEmailInput(e.target.value);
                  setLoginError('');
                }}
                placeholder="email@domain.com"
                autoFocus
                className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] placeholder:text-[#9C9C95] focus:border-[#181816] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#3C3C38]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={passInput}
                  onChange={(e) => {
                    setPassInput(e.target.value);
                    setLoginError('');
                  }}
                  placeholder="Masukkan password..."
                  className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] py-2.5 pr-10 pl-3.5 text-sm text-[#181816] placeholder:text-[#9C9C95] focus:border-[#181816] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                  aria-label={showPass ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#84847E] hover:text-[#181816]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {loginError && (
                <p className="mt-1.5 text-xs font-medium text-[#B43C32]">{loginError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#181816] py-3 text-sm font-semibold text-[#F4F4F0] transition hover:bg-[#2E2E2B] disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              {loggingIn ? 'Memeriksa...' : 'Masuk Panel Admin'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExitToPublic}
            className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#666660] transition hover:text-[#181816]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke halaman publik
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F4F0] text-[#181816]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E4DE] bg-[#F4F4F0]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-2">
            {circle.logoUrl && (
              <img
                src={circle.logoUrl}
                alt={circle.name}
                className="h-9 w-9 shrink-0 object-contain"
              />
            )}
            <span className="font-display text-sm font-bold tracking-tight text-[#181816] sm:text-base">
              {circle.name}
            </span>
            <span
              className={`font-mono-label hidden items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase sm:inline-flex ${
                isSupabaseConfigured
                  ? 'bg-[#E3F1E8] text-[#1F6B43]'
                  : 'bg-[#FBF6E8] text-[#8C6D1F]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSupabaseConfigured ? 'bg-[#1F6B43]' : 'bg-[#C4962C]'
                }`}
              />
              {isSupabaseConfigured ? 'Cloud Aktif' : 'Mode Lokal'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => void onRefreshCloud()}
                disabled={isSyncing}
                title="Ambil data terbaru dari Supabase"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D8D8D0] bg-white text-[#52524D] transition hover:border-[#181816] hover:text-[#181816] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onExitToPublic}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D8D8D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] sm:px-3.5"
            >
              Lihat Website
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Keluar sesi admin"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4E4DE] bg-[#EAEAE4] px-3 py-1.5 text-xs font-semibold text-[#52524D] transition hover:bg-[#DFDFD8] hover:text-[#181816]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-7 pb-20 sm:px-8 sm:pt-8">
        {/* Admin Navigation Tabs */}
        <div className="mb-7 border-b border-[#E4E4DE] sm:mb-8">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-3">
            {(
              [
                { id: 'rankings', label: 'Peringkat & Arsip' },
                { id: 'gallery', label: `Galeri Slide (${gallery.length})` },
                { id: 'members', label: `Warga & Foto (${members.length})` },
                { id: 'categories', label: `Kategori (${categories.length})` },
                { id: 'profile', label: 'Profil & Akun' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-[#181816] text-[#F4F4F0]'
                      : 'text-[#62625D] hover:bg-[#EAEAE4] hover:text-[#181816]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === 'rankings' && (
          <AdminRankingsTab
            categories={categories}
            members={members}
            scores={scores}
            archives={archives}
            onSave={onSaveCategoryScores}
            onArchive={onArchiveCategory}
            onDeleteArchive={onDeleteArchive}
          />
        )}

        {activeTab === 'gallery' && (
          <AdminGalleryTab
            slides={gallery}
            onUploadMedia={onUploadMedia}
            onAdd={onAddGallerySlide}
            onUpdate={onUpdateGallerySlide}
            onDelete={onDeleteGallerySlide}
            onMove={onMoveGallerySlide}
          />
        )}

        {activeTab === 'members' && (
          <AdminMembersTab
            members={members}
            onUploadMedia={onUploadMedia}
            onAdd={onAddMember}
            onUpdate={onUpdateMember}
            onDelete={onDeleteMember}
          />
        )}

        {activeTab === 'categories' && (
          <AdminCategoriesTab
            categories={categories}
            onAdd={onAddCategory}
            onUpdate={onUpdateCategory}
            onDelete={onDeleteCategory}
          />
        )}

        {activeTab === 'profile' && (
          <AdminProfileTab
            appData={appData}
            circle={circle}
            adminEmail={adminEmail}
            adminPassword={adminPassword}
            storageBytes={storageBytes}
            onUploadMedia={onUploadMedia}
            onUpdateCircle={onUpdateCircle}
            onUpdateCredentials={onUpdateCredentials}
            onImportJson={onImportJson}
            onResetAll={onResetAll}
          />
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TAB 1: ATUR PERINGKAT, SKOR & ARSIP PERIODE                                */
/* -------------------------------------------------------------------------- */
function AdminRankingsTab({
  categories,
  members,
  scores,
  archives,
  onSave,
  onArchive,
  onDeleteArchive,
}: {
  categories: Category[];
  members: Member[];
  scores: Record<string, Record<string, number>>;
  archives: ArchiveEdition[];
  onSave: (categoryId: string, nextScores: Record<string, number>, updateNote?: string) => void;
  onArchive: (categoryId: string, label?: string) => void;
  onDeleteArchive: (archiveId: string) => void;
}) {
  const [selectedCatId, setSelectedCatId] = useState(categories[0]?.id ?? '');
  const [draftOrder, setDraftOrder] = useState<string[]>([]);
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [draftNote, setDraftNote] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const selectedCat = useMemo(
    () => categories.find((c) => c.id === selectedCatId) ?? categories[0] ?? null,
    [categories, selectedCatId]
  );

  useEffect(() => {
    if (!selectedCat) return;
    if (selectedCat.id !== selectedCatId) {
      setSelectedCatId(selectedCat.id);
    }
    const ranked = computeRankedList(members, scores[selectedCat.id] ?? {});
    setDraftOrder(ranked.map((r) => r.id));
    const map: Record<string, string> = {};
    for (const r of ranked) {
      map[r.id] = String(r.score);
    }
    setDraftScores(map);
    setDraftNote(selectedCat.updateNote ?? '');
    setIsDirty(false);
  }, [selectedCat, selectedCatId, members, scores]);

  const memberById = useMemo(() => {
    const map: Record<string, Member> = {};
    for (const m of members) map[m.id] = m;
    return map;
  }, [members]);

  const tiedScoresSet = useMemo(() => {
    const freq: Record<number, number> = {};
    for (const id of draftOrder) {
      const val = Number(draftScores[id] || 0);
      freq[val] = (freq[val] ?? 0) + 1;
    }
    const ties = new Set<number>();
    for (const [scoreStr, count] of Object.entries(freq)) {
      if (count > 1) ties.add(Number(scoreStr));
    }
    return ties;
  }, [draftOrder, draftScores]);

  const handleSelectCategory = (nextCatId: string) => {
    if (nextCatId === selectedCatId) return;
    if (isDirty) {
      const ok = window.confirm(
        'Ada perubahan skor yang belum disimpan di kategori ini. Yakin pindah kategori?'
      );
      if (!ok) return;
    }
    setSelectedCatId(nextCatId);
  };

  const handleScoreChange = (memberId: string, value: string) => {
    if (value !== '' && !/^\d+$/.test(value)) return;
    setDraftScores((prev) => ({ ...prev, [memberId]: value }));
    setIsDirty(true);
  };

  const sortByDraftScores = () => {
    const sorted = [...draftOrder].sort((a, b) => {
      const sa = Number(draftScores[a] || 0);
      const sb = Number(draftScores[b] || 0);
      if (sb !== sa) return sb - sa;
      return (memberById[a]?.name ?? '').localeCompare(memberById[b]?.name ?? '', 'id');
    });
    setDraftOrder(sorted);
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= draftOrder.length) return;

    const nextOrder = [...draftOrder];
    const movingId = nextOrder[index];
    const swappedId = nextOrder[targetIdx];
    nextOrder[index] = swappedId;
    nextOrder[targetIdx] = movingId;

    const nextScores = { ...draftScores };
    const scoreMoving = Number(nextScores[movingId] || 0);
    const scoreSwapped = Number(nextScores[swappedId] || 0);

    if (scoreMoving !== scoreSwapped) {
      nextScores[movingId] = String(scoreSwapped);
      nextScores[swappedId] = String(scoreMoving);
    } else {
      const higherSlot = Math.min(index, targetIdx);
      for (let i = 0; i <= higherSlot; i++) {
        const id = nextOrder[i];
        nextScores[id] = String(Number(nextScores[id] || 0) + 1);
      }
    }

    setDraftOrder(nextOrder);
    setDraftScores(nextScores);
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!selectedCat) return;
    const numericMap: Record<string, number> = {};
    for (const id of draftOrder) {
      numericMap[id] = Math.max(0, Number(draftScores[id] || 0));
    }
    onSave(selectedCat.id, numericMap, draftNote);
    setIsDirty(false);
  };

  const handleArchive = () => {
    if (!selectedCat) return;
    if (isDirty) {
      handleSave();
    }
    onArchive(selectedCat.id, draftNote);
  };

  if (!selectedCat) {
    return (
      <div className="rounded-3xl border border-[#E4E4DE] bg-white p-10 text-center text-sm text-[#6E6E68]">
        Tambahkan kategori terlebih dahulu di tab Kategori.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181816]">
            Atur Peringkat &amp; Skor Resmi
          </h2>
          <p className="mt-1 text-sm text-[#666660]">
            Ketik skor hasil vote IG langsung atau geser urutan naik/turun, lalu simpan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleArchive}
            title="Simpan Top 3 kategori ini ke Arsip Periode"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#DFDFD8] bg-white px-4 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] sm:text-sm"
          >
            <Archive className="h-4 w-4" />
            Arsipkan Periode
          </button>

          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-semibold transition sm:text-sm ${
              isDirty
                ? 'bg-[#181816] text-[#F4F4F0] hover:bg-[#2E2E2B]'
                : 'border border-[#DFDFD8] bg-white text-[#52524D] hover:border-[#181816] hover:text-[#181816]'
            }`}
          >
            <Save className="h-4 w-4" />
            {isDirty ? 'Simpan Perubahan' : 'Tersimpan'}
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const active = cat.id === selectedCat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'border-[#181816] bg-[#181816] text-[#F4F4F0]'
                  : 'border-[#DFDFD8] bg-white text-[#52524D] hover:border-[#181816]'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E4DE] bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-[#52524D]">
            Label Sumber / Periode Update (tampil di halaman Klasemen)
          </label>
          <input
            type="text"
            value={draftNote}
            onChange={(e) => {
              setDraftNote(e.target.value);
              setIsDirty(true);
            }}
            placeholder="Mis. Hasil Vote IG · Vol. 02"
            className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={sortByDraftScores}
          className="shrink-0 whitespace-nowrap rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
        >
          Urutkan Sesuai Skor
        </button>
      </div>

      {tiedScoresSet.size > 0 && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6D5A9] bg-[#FBF6E8] px-4 py-2.5 text-xs text-[#6B541B]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Ada warga dengan <strong>skor seri</strong>. Jika skor sama persis, urutan otomatis
            mengikuti abjad nama — bedakan skor atau klik panah ↑/↓ untuk urutan pasti.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {draftOrder.map((id, idx) => {
          const m = memberById[id];
          if (!m) return null;
          const rank = idx + 1;
          const numericVal = Number(draftScores[id] || 0);
          const isTied = tiedScoresSet.has(numericVal);

          const badgeClass =
            rank === 1
              ? 'bg-[#181816] text-[#E3C068]'
              : rank === 2
              ? 'bg-[#475569] text-white'
              : rank === 3
              ? 'bg-[#8F5938] text-white'
              : 'bg-[#F0F0EB] text-[#5C5C56]';

          return (
            <div
              key={id}
              className="flex flex-col gap-3 rounded-2xl border border-[#E4E4DE] bg-white p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`font-mono-label flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${badgeClass}`}
                >
                  {String(rank).padStart(2, '0')}
                </span>

                <MemberAvatar
                  src={m.avatarUrl}
                  name={m.name}
                  tone={m.tone}
                  className="h-11 w-11"
                  roundedClassName="rounded-xl"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-base font-bold text-[#181816]">
                      {m.nickname}
                    </span>
                    {isTied && (
                      <span className="font-mono-label rounded-full bg-[#FBF6E8] px-2 py-0.5 text-[10px] font-medium text-[#8C6D1F]">
                        Seri
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs text-[#73736D]">{m.instagram || m.name}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#F0F0EA] pt-2.5 sm:border-t-0 sm:pt-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveRow(idx, -1)}
                    disabled={idx === 0}
                    title="Naikkan peringkat"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4DE] text-[#52524D] transition hover:border-[#181816] hover:text-[#181816] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveRow(idx, 1)}
                    disabled={idx === draftOrder.length - 1}
                    title="Turunkan peringkat"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4DE] text-[#52524D] transition hover:border-[#181816] hover:text-[#181816] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="font-mono-label text-[11px] text-[#7A7A73]">SKOR</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draftScores[id] ?? '0'}
                    onChange={(e) => handleScoreChange(id, e.target.value)}
                    onBlur={sortByDraftScores}
                    className="font-mono-label w-20 rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-right text-sm font-semibold text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {archives.length > 0 && (
        <div className="mt-4 rounded-3xl border border-[#E4E4DE] bg-white p-5">
          <h3 className="font-display text-base font-bold text-[#181816]">
            Arsip Periode Tersimpan ({archives.length})
          </h3>
          <div className="mt-3 flex flex-col gap-2">
            {archives.map((arc) => (
              <div
                key={arc.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#EFEFEA] bg-[#FAF9F6] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#181816]">
                    {arc.categoryName} · {arc.label}
                  </div>
                  <div className="truncate text-[11px] text-[#73736D]">
                    #1 {arc.topEntries[0]?.nickname ?? '-'} ({arc.topEntries[0]?.score ?? 0} pts)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteArchive(arc.id)}
                  title="Hapus arsip ini"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#7A7A73] hover:border-[#B43C32] hover:text-[#B43C32]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TAB 2: GALERI SLIDE FOTO KEBERSAMAAN                                       */
/* -------------------------------------------------------------------------- */
function AdminGalleryTab({
  slides,
  onUploadMedia,
  onAdd,
  onUpdate,
  onDelete,
  onMove,
}: {
  slides: GallerySlide[];
  onUploadMedia: AdminPageProps['onUploadMedia'];
  onAdd: AdminPageProps['onAddGallerySlide'];
  onUpdate: AdminPageProps['onUpdateGallerySlide'];
  onDelete: AdminPageProps['onDeleteGallerySlide'];
  onMove: AdminPageProps['onMoveGallerySlide'];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GallerySlide | null>(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [photoMode, setPhotoMode] = useState<'upload' | 'url'>('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setLocation('');
    setCaption('');
    setImageUrl('');
    setPhotoMode('upload');
    setUploadError('');
    setModalOpen(true);
  };

  const openEdit = (slide: GallerySlide) => {
    setEditing(slide);
    setTitle(slide.title);
    setLocation(slide.location);
    setCaption(slide.caption);
    setImageUrl(slide.imageUrl);
    setPhotoMode(slide.imageUrl.startsWith('http') ? 'url' : 'upload');
    setUploadError('');
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih file gambar (JPG, PNG, WebP).');
      return;
    }
    try {
      setUploading(true);
      setUploadError('');
      const url = await onUploadMedia(file, 'gallery', {
        maxWidth: 1280,
        aspect: 'wide',
      });
      setImageUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal upload foto.');
    } finally {
      setUploading(false);
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const payload = {
      title: title.trim(),
      location: location.trim(),
      caption: caption.trim(),
      imageUrl: imageUrl.trim() || '/hero-collage.jpg',
    };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181816]">
            Slide Foto Kebersamaan (Beranda)
          </h2>
          <p className="mt-1 text-sm text-[#666660]">
            Bisa tambah lebih dari 5 slide tanpa batas. Judul, lokasi, dan caption bersifat opsional.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-[#F4F4F0] transition hover:bg-[#2E2E2B]"
        >
          <Plus className="h-4 w-4" />
          Tambah Slide
        </button>
      </div>

      {slides.length === 0 ? (
        <div className="rounded-3xl border border-[#E4E4DE] bg-white p-10 text-center text-sm text-[#6E6E68]">
          Belum ada slide foto kebersamaan. Klik “Tambah Slide” untuk membuat slide pertama.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className="flex flex-col gap-3.5 rounded-2xl border border-[#E4E4DE] bg-white p-4 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex items-center justify-between sm:justify-start sm:gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onMove(idx, -1)}
                    disabled={idx === 0}
                    title="Geser ke atas"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4DE] text-[#52524D] hover:border-[#181816] hover:text-[#181816] disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMove(idx, 1)}
                    disabled={idx === slides.length - 1}
                    title="Geser ke bawah"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E4DE] text-[#52524D] hover:border-[#181816] hover:text-[#181816] disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="font-mono-label w-7 text-center text-xs font-semibold text-[#7A7A73]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-xl border border-[#ECECE6] bg-[#EAEAE4] sm:w-40">
                <img
                  src={slide.imageUrl}
                  alt={slide.title || `Slide ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-display text-base font-bold text-[#181816]">
                    {slide.title.trim() || `Slide #${String(idx + 1).padStart(2, '0')} (Tanpa judul)`}
                  </h3>
                  {slide.location.trim() && (
                    <span className="font-mono-label rounded-full border border-[#E6E6DF] bg-[#F7F7F4] px-2.5 py-0.5 text-[10px] text-[#666660]">
                      {slide.location}
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#666660]">
                  {slide.caption.trim() || 'Tanpa caption (tampil foto bersih).'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(slide)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Hapus slide "${slide.title.trim() || `#${idx + 1}`}"?`
                      )
                    ) {
                      onDelete(slide.id);
                    }
                  }}
                  title="Hapus slide"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4DE] text-[#7A7A73] transition hover:border-[#B43C32] hover:bg-[#FDF2F1] hover:text-[#B43C32]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E4E4DE] bg-[#F8F8F5] p-5 shadow-2xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#181816]">
                  {editing ? 'Edit Slide Kebersamaan' : 'Tambah Slide Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#52524D] hover:border-[#181816]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <div className="rounded-2xl border border-[#E4E4DE] bg-white p-3">
                  <div className="aspect-[16/9] max-h-40 w-full overflow-hidden rounded-xl bg-[#EAEAE4]">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Preview slide"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#8A8A83]">
                        Upload foto atau tempel URL gambar
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 rounded-full bg-[#F1F1EC] p-1">
                      <button
                        type="button"
                        onClick={() => setPhotoMode('upload')}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          photoMode === 'upload'
                            ? 'bg-[#181816] text-white'
                            : 'text-[#666660] hover:text-[#181816]'
                        }`}
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Upload Foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoMode('url')}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          photoMode === 'url'
                            ? 'bg-[#181816] text-white'
                            : 'text-[#666660] hover:text-[#181816]'
                        }`}
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        URL Gambar
                      </button>
                    </div>

                    {photoMode === 'upload' && (
                      <>
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#B6B6AE] bg-[#FAF9F6] px-4 py-1.5 text-xs font-semibold text-[#181816] hover:border-[#181816] disabled:opacity-60"
                        >
                          {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {uploading ? 'Mengupload...' : 'Pilih Foto dari Device'}
                        </button>
                      </>
                    )}
                  </div>

                  {photoMode === 'url' && (
                    <input
                      type="url"
                      value={imageUrl.startsWith('data:') ? '' : imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://contoh.com/foto-warti.jpg"
                      className="mt-2.5 w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
                    />
                  )}
                  {uploadError && (
                    <p className="mt-1.5 text-xs font-medium text-[#B43C32]">{uploadError}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Judul Momen <span className="font-normal text-[#8A8A83]">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Kosongkan jika foto saja"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Lokasi / Tanggal <span className="font-normal text-[#8A8A83]">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Mis. Warti · 2022"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                    Caption <span className="font-normal text-[#8A8A83]">(opsional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Boleh dikosongkan kalau tidak ingin pakai caption..."
                    className="w-full resize-none rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                  />
                </div>

                <div className="mt-1 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 rounded-full border border-[#DFDFD8] bg-white py-2.5 text-sm font-semibold text-[#52524D] hover:border-[#181816]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex-1 rounded-full bg-[#181816] py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2B] disabled:opacity-50"
                  >
                    {editing ? 'Simpan Slide' : 'Tambahkan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TAB 3: WARGA & FOTO                                                        */
/* -------------------------------------------------------------------------- */
function AdminMembersTab({
  members,
  onUploadMedia,
  onAdd,
  onUpdate,
  onDelete,
}: {
  members: Member[];
  onUploadMedia: AdminPageProps['onUploadMedia'];
  onAdd: AdminPageProps['onAddMember'];
  onUpdate: AdminPageProps['onUpdateMember'];
  onDelete: AdminPageProps['onDeleteMember'];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);

  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [role, setRole] = useState('');
  const [instagram, setInstagram] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [tone, setTone] = useState<EditorialTone>('stone');
  const [photoMode, setPhotoMode] = useState<'upload' | 'url'>('upload');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setNickname('');
    setRole('Warga penjajaha1');
    setInstagram('');
    setBio('');
    setAvatarUrl('');
    setTone(TONE_OPTIONS[members.length % TONE_OPTIONS.length].id);
    setPhotoMode('upload');
    setUploadError('');
    setModalOpen(true);
  };

  const openEdit = (m: Member) => {
    setEditing(m);
    setName(m.name);
    setNickname(m.nickname);
    setRole(m.role);
    setInstagram(m.instagram);
    setBio(m.bio);
    setAvatarUrl(m.avatarUrl);
    setTone(m.tone);
    setPhotoMode(m.avatarUrl.startsWith('http') ? 'url' : 'upload');
    setUploadError('');
    setModalOpen(true);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('File harus berupa gambar (JPG, PNG, WebP).');
      return;
    }
    try {
      setUploading(true);
      setUploadError('');
      const url = await onUploadMedia(file, 'avatars', {
        maxWidth: 640,
        aspect: 'portrait',
      });
      setAvatarUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal upload foto.');
    } finally {
      setUploading(false);
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const payload = {
      name: trimmedName,
      nickname: nickname.trim() || trimmedName.split(/\s+/)[0],
      role: role.trim(),
      instagram: instagram.trim(),
      bio: bio.trim(),
      avatarUrl: avatarUrl.trim(),
      tone,
    };

    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181816]">
            Kelola Warga &amp; Foto
          </h2>
          <p className="mt-1 text-sm text-[#666660]">
            Tambah warga baru, ganti foto langsung dari HP/laptop, atau ubah nama, IG, dan bio.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-[#F4F4F0] transition hover:bg-[#2E2E2B]"
        >
          <Plus className="h-4 w-4" />
          Tambah Warga
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div
            key={m.id}
            className="flex flex-col rounded-3xl border border-[#E4E4DE] bg-white p-4"
          >
            <div className="flex items-center gap-3.5">
              <MemberAvatar
                src={m.avatarUrl}
                name={m.name}
                tone={m.tone}
                className="h-16 w-16"
                roundedClassName="rounded-2xl"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-lg font-bold text-[#181816]">
                  {m.nickname}
                </h3>
                <p className="font-mono-label truncate text-xs text-[#73736D]">
                  {m.instagram || m.name}
                </p>
                {m.role && (
                  <span className="mt-1 inline-block rounded-full border border-[#E6E6DF] bg-[#F7F7F4] px-2 py-0.5 text-[10px] font-medium text-[#52524D]">
                    {m.role}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-[#62625D]">
              {m.bio || 'Belum ada bio singkat.'}
            </p>

            <div className="mt-4 flex items-center gap-2 border-t border-[#EFEFEA] pt-3">
              <button
                type="button"
                onClick={() => openEdit(m)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] py-2 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit / Ganti Foto
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Hapus ${m.name} dari circle?`)) {
                    onDelete(m.id);
                  }
                }}
                title="Hapus warga"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4DE] text-[#7A7A73] transition hover:border-[#B43C32] hover:bg-[#FDF2F1] hover:text-[#B43C32]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E4E4DE] bg-[#F8F8F5] p-5 shadow-2xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#181816]">
                  {editing ? 'Edit Warga' : 'Tambah Warga Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#52524D] hover:border-[#181816]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#E4E4DE] bg-white p-3.5 sm:flex-row">
                  <MemberAvatar
                    src={avatarUrl}
                    name={name || 'Warga'}
                    tone={tone}
                    className="aspect-[4/4.4] w-20 shrink-0"
                    roundedClassName="rounded-xl"
                  />

                  <div className="flex w-full flex-1 flex-col gap-2">
                    <div className="flex w-fit items-center gap-1 rounded-full bg-[#F1F1EC] p-1">
                      <button
                        type="button"
                        onClick={() => setPhotoMode('upload')}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          photoMode === 'upload'
                            ? 'bg-[#181816] text-white'
                            : 'text-[#666660] hover:text-[#181816]'
                        }`}
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Upload Foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoMode('url')}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          photoMode === 'url'
                            ? 'bg-[#181816] text-white'
                            : 'text-[#666660] hover:text-[#181816]'
                        }`}
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        URL Gambar
                      </button>
                    </div>

                    {photoMode === 'upload' ? (
                      <div className="flex w-full items-center gap-2">
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#B6B6AE] bg-[#FAF9F6] py-2 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-60"
                        >
                          {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {uploading ? 'Mengupload...' : 'Pilih Foto dari Device'}
                        </button>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="rounded-xl border border-[#E4E4DE] px-3 py-2 text-xs font-semibold text-[#7A7A73] hover:border-[#B43C32] hover:text-[#B43C32]"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    ) : (
                      <input
                        type="url"
                        value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://contoh.com/foto.jpg"
                        className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
                      />
                    )}
                    {uploadError && (
                      <p className="text-xs font-medium text-[#B43C32]">{uploadError}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Mis. Radit"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Nama Panggilan
                    </label>
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Mis. Radit"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Julukan / Role
                    </label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Mis. Warga penjajaha1"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="Mis. @radtyds"
                      className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                    Bio Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Ciri khas singkat di tongkrongan..."
                    className="w-full resize-none rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3C3C38]">
                    Warna Latar Cadangan
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTone(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          tone === t.id
                            ? 'border-[#181816] bg-[#181816] text-white'
                            : 'border-[#DFDFD8] bg-white text-[#52524D]'
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full border border-black/10 ${TONE_BG[t.id]}`} />
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-1 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 rounded-full border border-[#DFDFD8] bg-white py-2.5 text-sm font-semibold text-[#52524D] hover:border-[#181816]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex-1 rounded-full bg-[#181816] py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2B] disabled:opacity-50"
                  >
                    {editing ? 'Simpan' : 'Tambahkan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TAB 4: KATEGORI                                                            */
/* -------------------------------------------------------------------------- */
function AdminCategoriesTab({
  categories,
  onAdd,
  onUpdate,
  onDelete,
}: {
  categories: Category[];
  onAdd: AdminPageProps['onAddCategory'];
  onUpdate: AdminPageProps['onUpdateCategory'];
  onDelete: AdminPageProps['onDeleteCategory'];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [updateNote, setUpdateNote] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setUpdateNote('Hasil Vote IG · Vol. 01');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setUpdateNote(cat.updateNote);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editing) {
      onUpdate(editing.id, {
        name: trimmed,
        description: description.trim(),
        updateNote: updateNote.trim(),
      });
    } else {
      onAdd({
        name: trimmed,
        description: description.trim(),
        updateNote: updateNote.trim() || 'Hasil Vote IG',
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181816]">
            Kelola Kategori Klasemen
          </h2>
          <p className="mt-1 text-sm text-[#666660]">
            Tambah, ubah nama, atau hapus kategori klasemen.
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-[#F4F4F0] transition hover:bg-[#2E2E2B]"
        >
          <Plus className="h-4 w-4" />
          Tambah Kategori
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E4DE] bg-white p-4 sm:flex-row sm:items-center sm:px-5"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-label text-xs text-[#8A8A83]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display text-lg font-bold text-[#181816]">{cat.name}</h3>
                {cat.updateNote && (
                  <span className="font-mono-label rounded-full border border-[#E6E6DF] bg-[#F7F7F4] px-2.5 py-0.5 text-[10px] text-[#666660]">
                    {cat.updateNote}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#6E6E68]">
                {cat.description || 'Belum ada deskripsi kategori.'}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(cat)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                disabled={categories.length <= 1}
                onClick={() => {
                  if (window.confirm(`Hapus kategori "${cat.name}" beserta datanya?`)) {
                    onDelete(cat.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4DE] px-3 py-1.5 text-xs font-semibold text-[#7A7A73] transition hover:border-[#B43C32] hover:bg-[#FDF2F1] hover:text-[#B43C32] disabled:opacity-35"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-[#E4E4DE] bg-[#F8F8F5] p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#181816]">
                  {editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#52524D] hover:border-[#181816]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                    Nama Kategori *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mis. Cowo Paling Sultan"
                    className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                    Deskripsi Singkat
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Kriteria kategori..."
                    className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
                    Catatan Sumber / Periode
                  </label>
                  <input
                    type="text"
                    value={updateNote}
                    onChange={(e) => setUpdateNote(e.target.value)}
                    placeholder="Mis. Hasil Vote IG · Vol. 01"
                    className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:outline-none"
                  />
                </div>

                <div className="mt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 rounded-full border border-[#DFDFD8] bg-white py-2.5 text-sm font-semibold text-[#52524D] hover:border-[#181816]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-[#181816] py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2B]"
                  >
                    {editing ? 'Simpan' : 'Buat Kategori'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TAB 5: PROFIL CIRCLE, BACKUP & AKUN ADMIN                                  */
/* -------------------------------------------------------------------------- */
function AdminProfileTab({
  appData,
  circle,
  adminEmail,
  adminPassword,
  storageBytes,
  onUploadMedia,
  onUpdateCircle,
  onUpdateCredentials,
  onImportJson,
  onResetAll,
}: {
  appData: AppData;
  circle: CircleProfile;
  adminEmail: string;
  adminPassword: string;
  storageBytes: number;
  onUploadMedia: AdminPageProps['onUploadMedia'];
  onUpdateCircle: AdminPageProps['onUpdateCircle'];
  onUpdateCredentials: AdminPageProps['onUpdateCredentials'];
  onImportJson: AdminPageProps['onImportJson'];
  onResetAll: AdminPageProps['onResetAll'];
}) {
  const [name, setName] = useState(circle.name);
  const [school, setSchool] = useState(circle.school);
  const [established, setEstablished] = useState(circle.established);
  const [basecamp, setBasecamp] = useState(circle.basecamp);
  const [instagram, setInstagram] = useState(circle.instagram);
  const [tagline, setTagline] = useState(circle.tagline);
  const [description, setDescription] = useState(circle.description);
  const [coverImageUrl, setCoverImageUrl] = useState(circle.coverImageUrl);
  const [coverCaption, setCoverCaption] = useState(circle.coverCaption);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');

  const [newEmail, setNewEmail] = useState(adminEmail);
  const [newPass, setNewPass] = useState(isSupabaseConfigured ? '' : adminPassword);
  const coverRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(circle.name);
    setSchool(circle.school);
    setEstablished(circle.established);
    setBasecamp(circle.basecamp);
    setInstagram(circle.instagram);
    setTagline(circle.tagline);
    setDescription(circle.description);
    setCoverImageUrl(circle.coverImageUrl);
    setCoverCaption(circle.coverCaption);
  }, [circle]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCoverError('Pilih file gambar (JPG, PNG, WebP).');
      return;
    }
    try {
      setUploadingCover(true);
      setCoverError('');
      const url = await onUploadMedia(file, 'cover', {
        maxWidth: 1280,
        aspect: 'wide',
      });
      setCoverImageUrl(url);
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Gagal upload foto utama.');
    } finally {
      setUploadingCover(false);
    }
    e.target.value = '';
  };

  const handleSaveCircle = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCircle({
      name: name.trim() || 'penjajaha1',
      school: school.trim(),
      established: established.trim(),
      basecamp: basecamp.trim(),
      instagram: instagram.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      coverImageUrl: coverImageUrl.trim(),
      coverCaption: coverCaption.trim(),
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(appData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `penjajaha1-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const storageMb = (storageBytes / (1024 * 1024)).toFixed(2);
  const storagePct = Math.min(100, Math.round((storageBytes / (5 * 1024 * 1024)) * 100));

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleSaveCircle}
        className="rounded-3xl border border-[#E4E4DE] bg-white p-5 sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#181816]">
              Profil Tongkrongan (Beranda)
            </h2>
            <p className="mt-0.5 text-sm text-[#666660]">
              Atur cerita, Instagram circle, asal sekolah, tahun berdiri, dan foto kolase utama.
            </p>
          </div>
          <button
            type="submit"
            disabled={uploadingCover}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2B] disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Simpan Profil
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">Nama Circle</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Instagram Circle
            </label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@penjajaha1"
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Asal Sekolah
            </label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Tahun Berdiri
            </label>
            <input
              type="text"
              value={established}
              onChange={(e) => setEstablished(e.target.value)}
              placeholder="EST. 2022"
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Basecamp / Tongkrongan
            </label>
            <input
              type="text"
              value={basecamp}
              onChange={(e) => setBasecamp(e.target.value)}
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Headline / Tagline Beranda
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#3C3C38]">
              Cerita Singkat Circle
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-[#3C3C38]">
              Foto Kolase / Utama di Sebelah Teks Beranda
            </label>
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E4DE] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center">
              {coverImageUrl ? (
                <img
                  src={coverImageUrl}
                  alt="Preview foto utama"
                  className="aspect-[16/9] w-full rounded-xl object-cover sm:w-48"
                />
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center rounded-xl border border-dashed border-[#D0D0C8] bg-white text-xs text-[#8A8A83] sm:w-48">
                  Belum ada foto
                </div>
              )}
              <div className="flex flex-1 flex-col gap-2.5">
                <input
                  ref={coverRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#181816] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2E2B] disabled:opacity-60"
                  >
                    {uploadingCover ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    {uploadingCover ? 'Mengupload...' : 'Ganti Foto Utama'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverImageUrl('/hero-collage.jpg')}
                    className="rounded-full border border-[#DFDFD8] bg-white px-4 py-2 text-xs font-semibold text-[#52524D] hover:border-[#181816]"
                  >
                    Pakai Kolase Default
                  </button>
                </div>
                <input
                  type="text"
                  value={coverCaption}
                  onChange={(e) => setCoverCaption(e.target.value)}
                  placeholder="Caption kecil di bawah foto utama..."
                  className="w-full rounded-xl border border-[#DFDFD8] bg-white px-3 py-1.5 text-xs text-[#181816] focus:border-[#181816] focus:outline-none"
                />
                {coverError && (
                  <p className="text-xs font-medium text-[#B43C32]">{coverError}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Cloud Status + Backup Export/Import */}
      <div className="rounded-3xl border border-[#E4E4DE] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-[#1F6B43]" />
              <h3 className="font-display text-lg font-bold text-[#181816]">
                {isSupabaseConfigured ? 'Supabase Cloud Terhubung' : 'Penyimpanan Lokal & Backup'}
              </h3>
            </div>
            {isSupabaseConfigured ? (
              <p className="mt-1 text-xs leading-relaxed text-[#6E6E68]">
                Seluruh data warga, skor, kategori, arsip, dan foto (bucket <code className="font-mono-label">media</code>) tersimpan di Supabase Cloud dan sinkron otomatis ke semua HP teman.
              </p>
            ) : (
              <>
                <p className="mt-1 text-xs text-[#6E6E68]">
                  Terpakai <strong className="text-[#181816]">{storageMb} MB</strong> dari ~5.00 MB
                  kuota browser ({storagePct}%). Tambahkan env Supabase di Vercel untuk mengaktifkan sinkronisasi cloud.
                </p>
                <div className="mt-2.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#EAEAE4]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      storagePct > 80 ? 'bg-[#B43C32]' : 'bg-[#181816]'
                    }`}
                    style={{ width: `${Math.max(4, storagePct)}%` }}
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#181816] hover:border-[#181816]"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#181816] hover:border-[#181816]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
          </div>
        </div>
      </div>

      {/* Admin Password & Reset */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-[#E4E4DE] bg-white p-5">
          <h3 className="font-display text-lg font-bold text-[#181816]">
            {isSupabaseConfigured ? 'Ubah Password Admin' : 'Akun Login Admin'}
          </h3>
          <p className="mt-1 text-xs text-[#6E6E68]">
            {isSupabaseConfigured
              ? `Akun aktif: ${adminEmail}. Masukkan password baru (min. 6 karakter).`
              : 'Ubah email atau password login admin lokal.'}
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            {!isSupabaseConfigured && (
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email admin"
                className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
              />
            )}
            <div className="flex gap-2">
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Password baru..."
                className="flex-1 rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  void onUpdateCredentials(newEmail, newPass).then(() => {
                    if (isSupabaseConfigured) setNewPass('');
                  });
                }}
                className="shrink-0 whitespace-nowrap rounded-xl bg-[#181816] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E2E2B]"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#E4E4DE] bg-white p-5">
          <h3 className="font-display text-lg font-bold text-[#181816]">Reset Data Awal</h3>
          <p className="mt-1 text-xs text-[#6E6E68]">
            Kembalikan profil, 5 slide kebersamaan, 10 warga resmi penjajaha1, 6 kategori, dan skor ke setelan awal.
          </p>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Yakin ingin mereset semua data (termasuk di cloud) ke setelan awal 10 warga & 6 kategori?'
                )
              ) {
                onResetAll();
              }
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-[#181816] transition hover:border-[#B43C32] hover:bg-[#FDF2F1] hover:text-[#B43C32]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset ke Setelan Awal
          </button>
        </div>
      </div>
    </div>
  );
}
