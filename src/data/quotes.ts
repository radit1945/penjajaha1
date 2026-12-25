import type { Member } from '../types';
import { formatInstagramHandle } from '../utils/social';

export interface TongkronganQuote {
  id: string;
  quote: string;
  author: string;
  meta: string;
  accent: 'ochre' | 'terracotta';
}

/**
 * Daftar celetukan & kutipan khas tongkrongan penjajaha1.
 * Mudah diedit manual kapan saja; akan digabung dengan ciri khas warga aktif
 * untuk blok Infinite Marquee balon dialog.
 */
export const DEFAULT_TONGKRONGAN_QUOTES: TongkronganQuote[] = [
  {
    id: 'q-warti-1',
    quote: '“Bel pulang bunyi belum semenit, helm udah nyangkut di spion depan Warti.”',
    author: 'Catatan Warti',
    meta: 'Ritual Sepulang Sekolah',
    accent: 'ochre',
  },
  {
    id: 'q-warti-2',
    quote: '“Bilangnya mampir bentar minum es teh, tahu-tahu azan magrib baru pada berdiri.”',
    author: 'penjajaha1',
    meta: 'MAN 2 Kota Bekasi · 2022',
    accent: 'terracotta',
  },
  {
    id: 'q-warti-3',
    quote: '“Klasemen resmi ini mutlak hasil vote IG. Protes diterima hanya sambil traktir gorengan.”',
    author: 'Dewan Klasemen',
    meta: 'Aturan Tidak Tertulis',
    accent: 'ochre',
  },
  {
    id: 'q-warti-4',
    quote: '“Wacana bukber dari H-20, jadinya tetep dadakan dan foto barengnya paling heboh.”',
    author: 'Arsip Tongkrongan',
    meta: 'Momen Wajib Tahunan',
    accent: 'terracotta',
  },
  {
    id: 'q-warti-5',
    quote: '“Yang paling sering bilang ‘otw nih’ biasanya masih rebahan di kasur sambil cari kunci motor.”',
    author: 'Fakta Lapangan',
    meta: 'Basecamp Warti',
    accent: 'ochre',
  },
];

/**
 * Menghapus kata "circle" yang mungkin masih tersisa pada teks profil lama di database,
 * agar seluruh tampilan publik langsung menyebut "penjajaha1".
 */
export function stripCircleLabel(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bcircle\s+penjajaha1\b/gi, 'penjajaha1')
    .replace(/\bcircle\b/gi, 'penjajaha1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Menggabungkan bio/ciri khas singkat dari data warga asli + celetukan Warti
 * agar Speech-Bubble Marquee terasa otentik dan hidup.
 */
export function buildMarqueeQuotes(members: Member[]): TongkronganQuote[] {
  const memberBubbles: TongkronganQuote[] = members
    .filter((m) => m.bio.trim().length >= 8)
    .slice(0, 6)
    .map((m, idx) => ({
      id: `mq-${m.id}`,
      quote: `“${m.bio.trim().replace(/^["“]+|["”]+$/g, '')}”`,
      author: m.nickname || m.name,
      meta: formatInstagramHandle(m.instagram) || m.role || 'penjajaha1',
      accent: idx % 2 === 0 ? 'ochre' : 'terracotta',
    }));

  // Interleave member highlights with Warti sayings for a balanced editorial rhythm
  const combined: TongkronganQuote[] = [];
  const maxLen = Math.max(DEFAULT_TONGKRONGAN_QUOTES.length, memberBubbles.length);
  for (let i = 0; i < maxLen; i++) {
    if (DEFAULT_TONGKRONGAN_QUOTES[i]) combined.push(DEFAULT_TONGKRONGAN_QUOTES[i]);
    if (memberBubbles[i]) combined.push(memberBubbles[i]);
  }
  return combined.slice(0, 10);
}
