# penjajaha1 — Profil Circle & Klasemen Resmi

Web app editorial bergaya santai ala Awwwards untuk profil tongkrongan & klasemen resmi circle **penjajaha1** (React + Vite + Tailwind CSS v4 + Framer Motion).

## Struktur Halaman
- **`/` (Publik — Read-Only)**
  - **Profil Circle:** Perkenalan circle `penjajaha1`, foto bareng, daftar anggota bergaya editorial (klik untuk melihat profil & posisi di semua kategori), dan cuplikan pemegang posisi `#1`.
  - **Klasemen (Leaderboard):** Tab kategori (*Cowo Ternakal*, *Cowo Terbaik*, *Cowo Terkeren*, *Cowo Terbrengsek*). Peringkat `#1` tampil lebih besar (matte charcoal + aksen emas kalem), `#2` silver-slate, `#3` warm bronze, dan `#4+` putih bersih basic.
  - **Head-to-Head (Mode Fun):** Adu 2 anggota ala UwUFUFU untuk mencari juara versi masing-masing pengunjung (tidak mengubah klasemen resmi).
- **`/admin` (Khusus Admin)**
  - Dilindungi login passcode (default lokal: `penjajaha1`).
  - Atur **Peringkat & Skor** (ketik skor hasil vote IG langsung atau geser urutan naik/turun + label periode update), **Member & Foto** (upload dari device atau URL), **Kategori**, dan **Profil Circle**.

## Menjalankan Lokal
```bash
npm install
npm run dev
```

## Deploy ke Vercel & Upgrade ke Supabase
- File `vercel.json` sudah menyiapkan rewrite SPA sehingga `/admin` berfungsi mulus di Vercel.
- Skema tabel SQL + RLS Supabase tersedia di `src/services/supabase.example.ts`.
