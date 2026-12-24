/**
 * Panduan migrasi ke Supabase (Database + Storage Foto + Admin Auth)
 *
 * Publik 100% read-only (SELECT), sedangkan seluruh operasi edit/tulis
 * dikunci khusus untuk akun admin `penjajaha1@gmail.com`.
 *
 * 1. Install:
 *    npm install @supabase/supabase-js
 *
 * 2. Buat user di Supabase Dashboard -> Authentication -> Users:
 *    Email: penjajaha1@gmail.com
 *
 * 3. Jalankan SQL berikut di Supabase SQL Editor:
 *
 *    create table circle_profile (
 *      id text primary key default 'main',
 *      name text not null,
 *      tagline text default '',
 *      description text default '',
 *      school text default 'MAN 2 Kota Bekasi',
 *      established text default 'EST. 2022',
 *      basecamp text default 'Warti · Tiap Pulang Sekolah',
 *      instagram text default '@penjajaha1',
 *      logo_url text default '/logo-penjajaha1.jpg',
 *      cover_image_url text default '/hero-collage.jpg',
 *      cover_caption text default ''
 *    );
 *
 *    create table gallery_slides (
 *      id text primary key,
 *      title text default '',
 *      caption text default '',
 *      location text default '',
 *      image_url text not null,
 *      sort_order integer default 0,
 *      created_at timestamptz default now()
 *    );
 *
 *    create table members (
 *      id text primary key,
 *      name text not null,
 *      nickname text not null,
 *      role text default '',
 *      bio text default '',
 *      instagram text default '',
 *      avatar_url text default '',
 *      tone text default 'stone',
 *      created_at timestamptz default now()
 *    );
 *
 *    create table categories (
 *      id text primary key,
 *      name text not null,
 *      description text default '',
 *      update_note text default '',
 *      created_at timestamptz default now()
 *    );
 *
 *    create table scores (
 *      category_id text references categories(id) on delete cascade,
 *      member_id text references members(id) on delete cascade,
 *      score integer default 0,
 *      previous_rank integer,
 *      primary key (category_id, member_id)
 *    );
 *
 *    create table archive_editions (
 *      id text primary key,
 *      category_id text,
 *      category_name text not null,
 *      label text not null,
 *      top_entries jsonb not null default '[]',
 *      saved_at timestamptz default now()
 *    );
 *
 * 4. Aktifkan RLS pada semua tabel:
 *    - Policy SELECT untuk `anon` & `authenticated`: `using (true)`
 *    - Policy ALL untuk admin:
 *      `using (auth.jwt() ->> 'email' = 'penjajaha1@gmail.com')`
 *      `with check (auth.jwt() ->> 'email' = 'penjajaha1@gmail.com')`
 *
 * 5. Buat Storage Bucket public bernama `media` (untuk foto warga & galeri).
 *
 * 6. Salin `.env.example` menjadi `.env.local` dan tambahkan di Vercel Environment Variables.
 */

export const SUPABASE_SETUP_INFO = {
  bucketName: 'media',
  adminEmail: 'penjajaha1@gmail.com',
  tables: [
    'circle_profile',
    'gallery_slides',
    'members',
    'categories',
    'scores',
    'archive_editions',
  ] as const,
};
