import type {
  AppData,
  ArchiveEdition,
  ArchiveEntry,
  Category,
  CircleProfile,
  EditorialTone,
  GallerySlide,
  Member,
  PreviousRankMap,
  ScoreBoard,
} from '../types';
import { createSeedData } from '../data/seed';
import { ADMIN_EMAIL, MEDIA_BUCKET, supabase } from './supabaseClient';

export interface CloudLoadResult {
  data: AppData;
  isEmptyDatabase: boolean;
}

const VALID_TONES = new Set<EditorialTone>([
  'stone',
  'sage',
  'terracotta',
  'slate',
  'ochre',
]);

function toEditorialTone(value: unknown): EditorialTone {
  if (typeof value === 'string' && VALID_TONES.has(value as EditorialTone)) {
    return value as EditorialTone;
  }
  return 'stone';
}

/** Compresses an uploaded image into a sharp WebP Blob for Supabase Storage */
async function compressImageToBlob(
  file: File,
  options: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' } = {}
): Promise<Blob> {
  const { maxWidth = 640, aspect = 'portrait' } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }

        const targetRatio =
          aspect === 'wide' ? 16 / 9 : aspect === 'portrait' ? 4 / 5 : 1;
        const srcRatio = img.width / img.height;

        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }

        const outW = Math.min(maxWidth, Math.round(sw));
        const outH = Math.round(outW / targetRatio);

        canvas.width = outW;
        canvas.height = outH;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/webp',
          0.86
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/* -------------------------------------------------------------------------- */
/* AUTH HELPERS                                                               */
/* -------------------------------------------------------------------------- */
export async function getCloudAdminSession(): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  const email = data.session?.user?.email?.toLowerCase() ?? '';
  return email === ADMIN_EMAIL;
}

export async function signInCloudAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' };
  const cleanedEmail = email.trim().toLowerCase();
  if (cleanedEmail !== ADMIN_EMAIL) {
    return { ok: false, error: 'Email ini tidak terdaftar sebagai admin.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanedEmail,
    password,
  });

  if (error || !data.session) {
    const rawMsg = error?.message ?? '';
    console.warn('Supabase login error:', rawMsg);
    if (rawMsg.toLowerCase().includes('not confirmed')) {
      return {
        ok: false,
        error:
          'Email admin belum dikonfirmasi di Supabase. Buka Authentication → Users → konfirmasi user penjajaha1@gmail.com.',
      };
    }
    return {
      ok: false,
      error: rawMsg
        ? `Login gagal: ${rawMsg}`
        : 'Email atau password admin salah.',
    };
  }
  return { ok: true };
}

export async function signOutCloudAdmin(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function updateCloudAdminPassword(
  nextPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' };
  const cleaned = nextPassword.trim();
  if (cleaned.length < 6) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }
  const { error } = await supabase.auth.updateUser({ password: cleaned });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/* STORAGE UPLOAD                                                             */
/* -------------------------------------------------------------------------- */
export async function uploadCloudBlob(
  blob: Blob,
  folder: 'avatars' | 'gallery' | 'cover'
): Promise<string> {
  if (!supabase) throw new Error('Supabase belum aktif.');

  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(filePath, blob, {
    contentType: blob.type || 'image/webp',
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw new Error(`Gagal upload ke Supabase Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadCloudImage(
  file: File,
  folder: 'avatars' | 'gallery' | 'cover',
  options?: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' }
): Promise<string> {
  const blob = await compressImageToBlob(file, {
    maxWidth: options?.maxWidth ?? (folder === 'avatars' ? 640 : 1280),
    aspect: options?.aspect ?? (folder === 'avatars' ? 'portrait' : 'wide'),
  });
  return uploadCloudBlob(blob, folder);
}

/* -------------------------------------------------------------------------- */
/* READ ALL CLOUD DATA                                                        */
/* -------------------------------------------------------------------------- */
export async function fetchCloudData(): Promise<CloudLoadResult> {
  const fallback = createSeedData();
  if (!supabase) {
    return { data: fallback, isEmptyDatabase: false };
  }

  const [circleRes, galleryRes, membersRes, categoriesRes, scoresRes, archivesRes] =
    await Promise.all([
      supabase.from('circle_profile').select('*').eq('id', 'main').maybeSingle(),
      supabase
        .from('gallery_slides')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('members')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      supabase.from('scores').select('*'),
      supabase.from('archive_editions').select('*').order('saved_at', { ascending: false }),
    ]);

  const anyError =
    circleRes.error ||
    galleryRes.error ||
    membersRes.error ||
    categoriesRes.error ||
    scoresRes.error ||
    archivesRes.error;

  if (anyError) {
    throw new Error(anyError.message);
  }

  const memberRows = membersRes.data ?? [];
  const categoryRows = categoriesRes.data ?? [];
  const circleRow = circleRes.data;

  // First time after running SQL, tables are empty -> show clean seed UI until admin seeds DB
  if (!circleRow && memberRows.length === 0 && categoryRows.length === 0) {
    return { data: fallback, isEmptyDatabase: true };
  }

  const circle: CircleProfile = circleRow
    ? {
        name: circleRow.name ?? fallback.circle.name,
        tagline: circleRow.tagline ?? fallback.circle.tagline,
        description: circleRow.description ?? fallback.circle.description,
        school: circleRow.school ?? fallback.circle.school,
        established: circleRow.established ?? fallback.circle.established,
        basecamp: circleRow.basecamp ?? fallback.circle.basecamp,
        instagram: circleRow.instagram ?? fallback.circle.instagram,
        logoUrl:
          !circleRow.logo_url || circleRow.logo_url === '/logo-penjajaha1.jpg'
            ? '/logo-penjajaha1.png'
            : circleRow.logo_url,
        coverImageUrl: circleRow.cover_image_url ?? fallback.circle.coverImageUrl,
        coverCaption: circleRow.cover_caption ?? fallback.circle.coverCaption,
      }
    : fallback.circle;

  const gallery: GallerySlide[] = (galleryRes.data ?? []).map((g) => ({
    id: String(g.id),
    title: String(g.title ?? ''),
    caption: String(g.caption ?? ''),
    location: String(g.location ?? ''),
    imageUrl: String(g.image_url ?? ''),
    createdAt: String(g.created_at ?? new Date().toISOString()),
  }));

  const members: Member[] = memberRows.map((m) => ({
    id: String(m.id),
    name: String(m.name),
    nickname: String(m.nickname ?? m.name),
    role: String(m.role ?? ''),
    bio: String(m.bio ?? ''),
    instagram: String(m.instagram ?? ''),
    avatarUrl: String(m.avatar_url ?? ''),
    tone: toEditorialTone(m.tone),
    createdAt: String(m.created_at ?? new Date().toISOString()),
  }));

  const categories: Category[] = categoryRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    description: String(c.description ?? ''),
    updateNote: String(c.update_note ?? ''),
    createdAt: String(c.created_at ?? new Date().toISOString()),
  }));

  const scores: ScoreBoard = {};
  const previousRanks: PreviousRankMap = {};
  for (const cat of categories) {
    scores[cat.id] = {};
    previousRanks[cat.id] = {};
  }

  for (const s of scoresRes.data ?? []) {
    const catId = String(s.category_id);
    const memId = String(s.member_id);
    if (!scores[catId]) scores[catId] = {};
    if (!previousRanks[catId]) previousRanks[catId] = {};
    scores[catId][memId] = Number(s.score ?? 0);
    if (typeof s.previous_rank === 'number') {
      previousRanks[catId][memId] = s.previous_rank;
    }
  }

  const archives: ArchiveEdition[] = (archivesRes.data ?? []).map((a) => ({
    id: String(a.id),
    categoryId: String(a.category_id ?? ''),
    categoryName: String(a.category_name ?? ''),
    label: String(a.label ?? ''),
    savedAt: String(a.saved_at ?? new Date().toISOString()),
    topEntries: Array.isArray(a.top_entries) ? (a.top_entries as ArchiveEntry[]) : [],
  }));

  return {
    data: {
      circle,
      gallery,
      members,
      categories,
      scores,
      previousRanks,
      archives,
      adminEmail: ADMIN_EMAIL,
      adminPassword: '',
      lastUpdated: new Date().toISOString(),
    },
    isEmptyDatabase: false,
  };
}

/* -------------------------------------------------------------------------- */
/* WRITE OPERATIONS (ADMIN ONLY VIA RLS)                                      */
/* -------------------------------------------------------------------------- */
export async function upsertCircleCloud(circle: CircleProfile): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('circle_profile').upsert({
    id: 'main',
    name: circle.name,
    tagline: circle.tagline,
    description: circle.description,
    school: circle.school,
    established: circle.established,
    basecamp: circle.basecamp,
    instagram: circle.instagram,
    logo_url: circle.logoUrl,
    cover_image_url: circle.coverImageUrl,
    cover_caption: circle.coverCaption,
  });
  if (error) throw new Error(error.message);
}

export async function upsertMemberCloud(member: Member, sortOrder: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('members').upsert({
    id: member.id,
    name: member.name,
    nickname: member.nickname,
    role: member.role,
    bio: member.bio,
    instagram: member.instagram,
    avatar_url: member.avatarUrl,
    tone: member.tone,
    sort_order: sortOrder,
    created_at: member.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function deleteMemberCloud(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('members').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertCategoryCloud(
  category: Category,
  sortOrder: number
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('categories').upsert({
    id: category.id,
    name: category.name,
    description: category.description,
    update_note: category.updateNote,
    sort_order: sortOrder,
    created_at: category.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function deleteCategoryCloud(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function reorderCategoriesCloud(categories: Category[]): Promise<void> {
  if (!supabase || categories.length === 0) return;
  const rows = categories.map((c, idx) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    update_note: c.updateNote,
    sort_order: idx,
    created_at: c.createdAt,
  }));
  const { error } = await supabase.from('categories').upsert(rows);
  if (error) throw new Error(error.message);
}

export async function upsertCategoryScoresCloud(
  categoryId: string,
  scoresMap: Record<string, number>,
  previousRanksMap: Record<string, number>,
  updateNote?: string
): Promise<void> {
  if (!supabase) return;

  if (typeof updateNote === 'string') {
    const { error: catErr } = await supabase
      .from('categories')
      .update({ update_note: updateNote.trim() })
      .eq('id', categoryId);
    if (catErr) throw new Error(catErr.message);
  }

  const rows = Object.entries(scoresMap).map(([memberId, score]) => ({
    category_id: categoryId,
    member_id: memberId,
    score: Math.max(0, Math.round(score)),
    previous_rank: previousRanksMap[memberId] ?? null,
  }));

  if (rows.length > 0) {
    const { error } = await supabase.from('scores').upsert(rows);
    if (error) throw new Error(error.message);
  }
}

export async function upsertGallerySlideCloud(
  slide: GallerySlide,
  sortOrder: number
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('gallery_slides').upsert({
    id: slide.id,
    title: slide.title,
    caption: slide.caption,
    location: slide.location,
    image_url: slide.imageUrl,
    sort_order: sortOrder,
    created_at: slide.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function reorderGallerySlidesCloud(slides: GallerySlide[]): Promise<void> {
  if (!supabase || slides.length === 0) return;
  const rows = slides.map((s, idx) => ({
    id: s.id,
    title: s.title,
    caption: s.caption,
    location: s.location,
    image_url: s.imageUrl,
    sort_order: idx,
    created_at: s.createdAt,
  }));
  const { error } = await supabase.from('gallery_slides').upsert(rows);
  if (error) throw new Error(error.message);
}

export async function deleteGallerySlideCloud(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('gallery_slides').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function insertArchiveCloud(edition: ArchiveEdition): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('archive_editions').upsert({
    id: edition.id,
    category_id: edition.categoryId,
    category_name: edition.categoryName,
    label: edition.label,
    top_entries: edition.topEntries,
    saved_at: edition.savedAt,
  });
  if (error) throw new Error(error.message);
}

export async function deleteArchiveCloud(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('archive_editions').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Full database seed / restore (used automatically on first admin login when DB is empty,
 * and on Import JSON or Reset to Default).
 */
export async function replaceAllCloudData(appData: AppData): Promise<void> {
  if (!supabase) return;

  // Clear dependent tables first, then re-insert cleanly
  const delScores = await supabase.from('scores').delete().neq('category_id', '__never__');
  if (delScores.error) throw new Error(delScores.error.message);

  const delArchives = await supabase.from('archive_editions').delete().neq('id', '__never__');
  if (delArchives.error) throw new Error(delArchives.error.message);

  const delSlides = await supabase.from('gallery_slides').delete().neq('id', '__never__');
  if (delSlides.error) throw new Error(delSlides.error.message);

  const delCats = await supabase.from('categories').delete().neq('id', '__never__');
  if (delCats.error) throw new Error(delCats.error.message);

  const delMembers = await supabase.from('members').delete().neq('id', '__never__');
  if (delMembers.error) throw new Error(delMembers.error.message);

  await upsertCircleCloud(appData.circle);

  if (appData.members.length > 0) {
    const { error } = await supabase.from('members').upsert(
      appData.members.map((m, idx) => ({
        id: m.id,
        name: m.name,
        nickname: m.nickname,
        role: m.role,
        bio: m.bio,
        instagram: m.instagram,
        avatar_url: m.avatarUrl,
        tone: m.tone,
        sort_order: idx,
        created_at: m.createdAt,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (appData.categories.length > 0) {
    const { error } = await supabase.from('categories').upsert(
      appData.categories.map((c, idx) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        update_note: c.updateNote,
        sort_order: idx,
        created_at: c.createdAt,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (appData.gallery.length > 0) {
    await reorderGallerySlidesCloud(appData.gallery);
  }

  const scoreRows: Array<{
    category_id: string;
    member_id: string;
    score: number;
    previous_rank: number | null;
  }> = [];

  for (const cat of appData.categories) {
    const catScores = appData.scores[cat.id] ?? {};
    const catPrev = appData.previousRanks[cat.id] ?? {};
    for (const m of appData.members) {
      scoreRows.push({
        category_id: cat.id,
        member_id: m.id,
        score: Math.max(0, Math.round(catScores[m.id] ?? 0)),
        previous_rank: typeof catPrev[m.id] === 'number' ? catPrev[m.id] : null,
      });
    }
  }

  if (scoreRows.length > 0) {
    const { error } = await supabase.from('scores').upsert(scoreRows);
    if (error) throw new Error(error.message);
  }

  if (appData.archives.length > 0) {
    const { error } = await supabase.from('archive_editions').upsert(
      appData.archives.map((a) => ({
        id: a.id,
        category_id: a.categoryId,
        category_name: a.categoryName,
        label: a.label,
        top_entries: a.topEntries,
        saved_at: a.savedAt,
      }))
    );
    if (error) throw new Error(error.message);
  }
}
