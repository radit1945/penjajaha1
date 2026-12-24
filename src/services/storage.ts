import type { AppData } from '../types';
import { createSeedData } from '../data/seed';

const STORAGE_KEY = 'penjajaha1_editorial_v6';
const CATS_MIGRATION_KEY = 'penjajaha1_cats_tersedih_terbucin_v1';
const ADMIN_SESSION_KEY = 'penjajaha1_admin_authed_v6';

export interface SaveResult {
  ok: boolean;
  bytesUsed: number;
  error?: string;
}

export interface DataRepository {
  load(): AppData;
  save(data: AppData): SaveResult;
  reset(): AppData;
  getStorageBytes(): number;
  uploadImage(
    file: File,
    options?: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' }
  ): Promise<string>;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal memproses gambar.'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsDataURL(blob);
  });
}

/** Ensures image URLs use only safe protocols (http, https, root-relative, or data:image) */
export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return '';
}

async function compressImage(
  file: File,
  options: { maxWidth?: number; aspect?: 'square' | 'portrait' | 'wide' } = {}
): Promise<string> {
  const { maxWidth = 420, aspect = 'portrait' } = options;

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
          resolve(reader.result as string);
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

        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const localStorageRepository: DataRepository = {
  load(): AppData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (
        !parsed.circle ||
        !Array.isArray(parsed.members) ||
        !Array.isArray(parsed.categories) ||
        !parsed.scores
      ) {
        const seeded = createSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const fallback = createSeedData();
      let categories = parsed.categories;
      let scores = parsed.scores;
      let previousRanks = parsed.previousRanks ?? {};

      // One-time non-destructive migration to append Cowo Tersedih & Cowo Terbucin
      // without erasing any edits the user already made in localStorage.
      if (!window.localStorage.getItem(CATS_MIGRATION_KEY)) {
        const extraIds = ['cat-tersedih', 'cat-terbucin'];
        const existingIds = new Set(categories.map((c) => c.id));
        const nextCats = [...categories];
        const nextScores = { ...scores };
        const nextPrev = { ...previousRanks };

        for (const extraId of extraIds) {
          if (!existingIds.has(extraId)) {
            const seedCat = fallback.categories.find((c) => c.id === extraId);
            if (seedCat) {
              nextCats.push(seedCat);
              const catScoreMap: Record<string, number> = {};
              const seedScores = fallback.scores[extraId] ?? {};
              for (const m of parsed.members) {
                catScoreMap[m.id] = seedScores[m.id] ?? 0;
              }
              nextScores[extraId] = catScoreMap;
              nextPrev[extraId] = fallback.previousRanks[extraId] ?? {};
            }
          }
        }

        categories = nextCats;
        scores = nextScores;
        previousRanks = nextPrev;
        window.localStorage.setItem(CATS_MIGRATION_KEY, '1');
      }

      const mergedCircle = {
        ...fallback.circle,
        ...parsed.circle,
      };
      if (mergedCircle.logoUrl === '/logo-penjajaha1.jpg') {
        mergedCircle.logoUrl = '/logo-penjajaha1.png';
      }

      return {
        circle: mergedCircle,
        gallery: Array.isArray(parsed.gallery) ? parsed.gallery : fallback.gallery,
        members: parsed.members,
        categories,
        scores,
        previousRanks,
        archives: Array.isArray(parsed.archives) ? parsed.archives : fallback.archives,
        adminEmail: parsed.adminEmail ?? fallback.adminEmail,
        adminPassword: parsed.adminPassword ?? fallback.adminPassword,
        lastUpdated: parsed.lastUpdated ?? new Date().toISOString(),
      };
    } catch {
      return createSeedData();
    }
  },

  save(data: AppData): SaveResult {
    const serialized = JSON.stringify(data);
    const bytesUsed = new Blob([serialized]).size;
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      return { ok: true, bytesUsed };
    } catch {
      return {
        ok: false,
        bytesUsed,
        error:
          'Penyimpanan browser penuh (~5 MB). Gunakan URL gambar atau sambungkan ke Supabase Storage.',
      };
    }
  },

  reset(): AppData {
    const seeded = createSeedData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    } catch {
      // ignore
    }
    return seeded;
  },

  getStorageBytes(): number {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) ?? '';
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  },

  uploadImage(file: File, options) {
    return compressImage(file, options);
  },
};

export function isAdminSessionActive(): boolean {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminSession(active: boolean): void {
  try {
    if (active) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export const repository: DataRepository = localStorageRepository;
