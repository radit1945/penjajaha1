import type { AppData, ArchiveEdition, EditorialTone, GallerySlide, Member } from '../types';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function makeEditorialPortrait(
  bg: string,
  accent: string,
  skin: string,
  hair: string,
  outfit: string,
  detail: 'glasses' | 'cap' | 'turtleneck' | 'collar' | 'shades'
): string {
  const detailSvg =
    detail === 'glasses'
      ? `<g fill="none" stroke="#181816" stroke-width="2.4">
          <rect x="86" y="106" width="28" height="19" rx="6"/>
          <rect x="126" y="106" width="28" height="19" rx="6"/>
          <line x1="114" y1="115" x2="126" y2="115"/>
        </g>`
      : detail === 'shades'
      ? `<g fill="#181816">
          <rect x="84" y="106" width="32" height="18" rx="5"/>
          <rect x="124" y="106" width="32" height="18" rx="5"/>
          <rect x="114" y="111" width="12" height="3.5"/>
        </g>`
      : detail === 'cap'
      ? `<g>
          <path d="M72 95c4-28 24-40 48-40s44 12 48 40z" fill="${outfit}"/>
          <path d="M112 88h62c3 0 4 9-6 11h-56z" fill="#181816" opacity="0.85"/>
        </g>`
      : detail === 'turtleneck'
      ? `<rect x="96" y="156" width="48" height="24" rx="8" fill="${outfit}"/>`
      : `<path d="M98 168l22 22 22-22" fill="none" stroke="#F4F4F0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
    <rect width="240" height="280" fill="${bg}"/>
    <circle cx="195" cy="48" r="56" fill="${accent}" opacity="0.35"/>
    <circle cx="36" cy="240" r="68" fill="${accent}" opacity="0.22"/>
    <path d="M36 280c8-56 38-86 84-86s76 30 84 86z" fill="${outfit}"/>
    <rect x="102" y="148" width="36" height="36" rx="14" fill="${skin}"/>
    <circle cx="120" cy="114" r="46" fill="${skin}"/>
    <path d="M74 110c0-32 20-48 46-48s46 16 46 48c-9-16-24-22-46-22s-37 6-46 22z" fill="${hair}"/>
    <circle cx="102" cy="116" r="3.6" fill="#181816"/>
    <circle cx="138" cy="116" r="3.6" fill="#181816"/>
    <path d="M108 134q12 9 24 0" fill="none" stroke="#181816" stroke-width="2.8" stroke-linecap="round"/>
    ${detailSvg}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeDummySlideArt(
  indexLabel: string,
  headline: string,
  subtitle: string,
  bg: string,
  surface: string,
  accent: string,
  textColor: string
): string {
  const safeLabel = escapeXml(indexLabel);
  const safeHeadline = escapeXml(headline);
  const safeSubtitle = escapeXml(subtitle);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
    <rect width="960" height="540" fill="${bg}"/>
    <circle cx="790" cy="120" r="190" fill="${accent}" opacity="0.18"/>
    <circle cx="140" cy="460" r="220" fill="${surface}" opacity="0.35"/>
    <rect x="44" y="44" width="872" height="452" rx="22" fill="none" stroke="${textColor}" stroke-opacity="0.14" stroke-width="1.5"/>
    <g stroke="${accent}" stroke-opacity="0.35" stroke-width="2" fill="none">
      <line x1="740" y1="80" x2="740" y2="460"/>
      <line x1="775" y1="95" x2="775" y2="460"/>
      <line x1="810" y1="110" x2="810" y2="460"/>
      <path d="M680 320 L775 260 L870 320 Z" fill="${accent}" fill-opacity="0.12"/>
      <rect x="705" y="320" width="140" height="78" rx="4" fill="${accent}" fill-opacity="0.08"/>
    </g>
    <text x="84" y="114" font-family="monospace" font-size="15" letter-spacing="4" fill="${accent}">${safeLabel} · PENJAJAHA1 ARCHIVE</text>
    <text x="84" y="292" font-family="sans-serif" font-weight="800" font-size="38" fill="${textColor}">${safeHeadline}</text>
    <text x="84" y="340" font-family="sans-serif" font-size="20" fill="${textColor}" opacity="0.72">${safeSubtitle}</text>
    <text x="84" y="454" font-family="monospace" font-size="13" letter-spacing="2" fill="${textColor}" opacity="0.5">DUMMY SLIDE · GANTI FOTO ASLI MELALUI PANEL ADMIN</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const TONE_BG: Record<EditorialTone, string> = {
  stone: 'bg-[#E7E5DE] text-[#2C2C28]',
  sage: 'bg-[#DFE6DF] text-[#263329]',
  terracotta: 'bg-[#EADFD7] text-[#3B261C]',
  slate: 'bg-[#DFE4EA] text-[#242D38]',
  ochre: 'bg-[#EFE7D5] text-[#3A301B]',
};

export function createSeedData(): AppData {
  const now = new Date().toISOString();

  const gallery: GallerySlide[] = [
    {
      id: 'slide-01',
      title: 'Lepas Bel Pulang, Langsung Warti',
      caption:
        'Ritual wajib setelah pelajaran terakhir di MAN 2 Kota Bekasi: seragam masih nempel, parkir berjejer, lalu lanjut cerita panjang di bangku Warti.',
      location: 'Warti · Sepulang Sekolah',
      imageUrl: makeDummySlideArt(
        'SLIDE 01',
        'Lepas Bel Pulang, Langsung Warti',
        'Tempat paling jujur buat melepas penat sehabis jam pelajaran.',
        '#1D3329',
        '#2C4A3B',
        '#D4A853',
        '#F5F3EC'
      ),
      createdAt: now,
    },
    {
      id: 'slide-02',
      title: 'Satu Sekolah, Satu Tongkrongan',
      caption:
        'Dari kelas yang beda sampai akhirnya nyatu di satu meja yang sama—semua obrolan serius ujungnya tetap jadi bahan ketawa.',
      location: 'MAN 2 Kota Bekasi',
      imageUrl: makeDummySlideArt(
        'SLIDE 02',
        'Satu Sekolah, Satu Tongkrongan',
        'Kenangan seragam putih abu & pramuka yang nggak ada duanya.',
        '#ECE8DF',
        '#DCD5C6',
        '#214434',
        '#181816'
      ),
      createdAt: now,
    },
    {
      id: 'slide-03',
      title: 'Saung Malam & Mabar Tanpa Jeda',
      caption:
        'Kalau udah duduk melingkar di atas saung, lupa waktu itu sudah pasti. Dari push rank sampai bahas rencana masa depan yang entah kapan kejadian.',
      location: 'Saung Warti · Malam',
      imageUrl: makeDummySlideArt(
        'SLIDE 03',
        'Saung Malam & Mabar',
        'Duduk melingkar, suara ribut, dan tawa yang selalu bikin betah.',
        '#1C1B18',
        '#2E2C27',
        '#E0B963',
        '#F4F4F0'
      ),
      createdAt: now,
    },
    {
      id: 'slide-04',
      title: 'Momen Event & Foto Batik Bareng',
      caption:
        'Setiap ada acara sekolah atau hari besar, agenda paling penting tetap satu: kumpul lengkap lalu ambil foto bareng sebelum bubar.',
      location: 'Halaman MAN 2 Bekasi',
      imageUrl: makeDummySlideArt(
        'SLIDE 04',
        'Momen Event & Hari Besar',
        'Beda seragam, beda acara, tapi formasi foto tetap solid.',
        '#E6EAE6',
        '#CFD8CF',
        '#2A4D3B',
        '#181816'
      ),
      createdAt: now,
    },
    {
      id: 'slide-05',
      title: 'Arsip Cerita Sejak 2022',
      caption:
        'Suatu hari nanti pas udah jalan di rute masing-masing, galeri kecil ini bakal jadi pengingat tempat paling seru waktu SMA.',
      location: 'Bekasi · Est. 2022',
      imageUrl: makeDummySlideArt(
        'SLIDE 05',
        'Arsip Cerita Sejak 2022',
        'Biar nanti selalu ada alasan buat balik nongkrong bareng lagi.',
        '#EFE8DC',
        '#DFD3BF',
        '#8F5938',
        '#181816'
      ),
      createdAt: now,
    },
  ];

  const categories = [
    {
      id: 'cat-ternakal',
      name: 'Cowo Ternakal',
      description: 'Paling susah dibilangin & selalu jadi dalang ide nyeleneh di Warti.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
    {
      id: 'cat-terbaik',
      name: 'Cowo Terbaik',
      description: 'Paling solid, bisa diandelin kapan aja, dan selalu jaga suasana.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
    {
      id: 'cat-terkeren',
      name: 'Cowo Terkeren',
      description: 'Pembawaan tenang, tampilan selalu rapi, paling sering mencuri perhatian.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
    {
      id: 'cat-terbrengsek',
      name: 'Cowo Terbrengsek',
      description: 'Janji manis nomor satu, tapi paling jago ngilang pas lagi dicari.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
    {
      id: 'cat-tersedih',
      name: 'Cowo Tersedih',
      description: 'Paling sering galau tipis-tipis, playlist malamnya penuh lagu patah hati.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
    {
      id: 'cat-terbucin',
      name: 'Cowo Terbucin',
      description: 'Kalau udah sayang, panggilan tongkrongan Warti bisa langsung kalah telak.',
      updateNote: 'Hasil Vote IG · Vol. 01',
      createdAt: now,
    },
  ];

  // 10 official members of penjajaha1 (MAN 2 Kota Bekasi · EST. 2022)
  const members: Member[] = [
    {
      id: 'mem-radit',
      name: 'Radit',
      nickname: 'Radit',
      role: 'Warga penjajaha1',
      bio: 'Alumni bangku Warti sepulang sekolah, siap hadir kalau tongkrongan mulai ramai.',
      instagram: '@radtyds',
      avatarUrl: makeEditorialPortrait('#EAE3D8', '#D4A373', '#E6B88A', '#1E1D1B', '#272724', 'shades'),
      tone: 'terracotta',
      createdAt: now,
    },
    {
      id: 'mem-gilang',
      name: 'Gilang',
      nickname: 'Gilang',
      role: 'Warga penjajaha1',
      bio: 'Penghuni tetap obrolan sore di Warti MAN 2 Kota Bekasi.',
      instagram: '@gilsssfsl',
      avatarUrl: makeEditorialPortrait('#DFE5EA', '#94A3B8', '#DDA97B', '#23201E', '#334155', 'glasses'),
      tone: 'slate',
      createdAt: now,
    },
    {
      id: 'mem-azka',
      name: 'Azka',
      nickname: 'Azka',
      role: 'Warga penjajaha1',
      bio: 'Tenang di luar, selalu punya bahan obrolan seru begitu duduk bareng.',
      instagram: '@azkaalasy',
      avatarUrl: makeEditorialPortrait('#E1E8E0', '#8FA98F', '#E2B486', '#2B211A', '#2F4336', 'cap'),
      tone: 'sage',
      createdAt: now,
    },
    {
      id: 'mem-faiz',
      name: 'Faiz',
      nickname: 'Faiz',
      role: 'Warga penjajaha1',
      bio: 'Paling cepet merapat kalau ada agenda nongkrong dadakan.',
      instagram: '@_faizakbrr',
      avatarUrl: makeEditorialPortrait('#ECE6D9', '#C8A96B', '#D9A474', '#1A1918', '#3B342A', 'turtleneck'),
      tone: 'ochre',
      createdAt: now,
    },
    {
      id: 'mem-napi',
      name: 'Napi',
      nickname: 'Napi',
      role: 'Warga penjajaha1',
      bio: 'Selalu bikin suasana meja Warti hidup dari awal sampai bubar.',
      instagram: '@faizelnafie',
      avatarUrl: makeEditorialPortrait('#E7E5DF', '#B8B3A6', '#ECC29B', '#2F241C', '#1F2022', 'collar'),
      tone: 'stone',
      createdAt: now,
    },
    {
      id: 'mem-raga',
      name: 'Raga',
      nickname: 'Raga',
      role: 'Warga penjajaha1',
      bio: 'Satu komando kalau urusan kumpul dan foto bareng circle.',
      instagram: '@dewantrrr',
      avatarUrl: makeEditorialPortrait('#E6E2D8', '#B6956A', '#E0B083', '#1E1B18', '#2A332D', 'shades'),
      tone: 'ochre',
      createdAt: now,
    },
    {
      id: 'mem-yoga',
      name: 'Yoga',
      nickname: 'Yoga',
      role: 'Warga penjajaha1',
      bio: 'Santai, asik diajak diskusi apa saja sampai sore di Warti.',
      instagram: '@arfyga',
      avatarUrl: makeEditorialPortrait('#E0E6EA', '#8CA3B5', '#E8BE96', '#25211E', '#26303D', 'glasses'),
      tone: 'slate',
      createdAt: now,
    },
    {
      id: 'mem-irul',
      name: 'Irul',
      nickname: 'Irul',
      role: 'Warga penjajaha1',
      bio: 'Nggak pernah absen kalau tongkrongan sudah ngumpul lengkap.',
      instagram: '@nusantaracrl',
      avatarUrl: makeEditorialPortrait('#E2E8E2', '#7E9C85', '#D6A070', '#1B1917', '#24362B', 'cap'),
      tone: 'sage',
      createdAt: now,
    },
    {
      id: 'mem-suryo',
      name: 'Suryo',
      nickname: 'Suryo',
      role: 'Warga penjajaha1',
      bio: 'Pembawaan kalem tapi celetukannya selalu pas di momennya.',
      instagram: '@akhdansuryo_',
      avatarUrl: makeEditorialPortrait('#ECE2DA', '#C48B6B', '#E3B489', '#221C18', '#332924', 'turtleneck'),
      tone: 'terracotta',
      createdAt: now,
    },
    {
      id: 'mem-papit',
      name: 'Papit',
      nickname: 'Papit',
      role: 'Warga penjajaha1',
      bio: 'Warga lama sejak 2022 yang selalu jadi pelengkap cerita penjajaha1.',
      instagram: '@faajarsykh_',
      avatarUrl: makeEditorialPortrait('#E8E7E2', '#A8A59B', '#DFB086', '#1D1C1A', '#2B2B28', 'collar'),
      tone: 'stone',
      createdAt: now,
    },
  ];

  const scores: Record<string, Record<string, number>> = {
    'cat-ternakal': {
      'mem-gilang': 92,
      'mem-napi': 86,
      'mem-raga': 81,
      'mem-radit': 74,
      'mem-faiz': 69,
      'mem-irul': 63,
      'mem-papit': 58,
      'mem-yoga': 52,
      'mem-suryo': 47,
      'mem-azka': 41,
    },
    'cat-terbaik': {
      'mem-azka': 95,
      'mem-suryo': 88,
      'mem-yoga': 83,
      'mem-papit': 77,
      'mem-radit': 72,
      'mem-faiz': 66,
      'mem-irul': 61,
      'mem-raga': 55,
      'mem-napi': 50,
      'mem-gilang': 44,
    },
    'cat-terkeren': {
      'mem-radit': 94,
      'mem-faiz': 87,
      'mem-raga': 82,
      'mem-azka': 76,
      'mem-gilang': 71,
      'mem-yoga': 65,
      'mem-suryo': 60,
      'mem-napi': 54,
      'mem-papit': 49,
      'mem-irul': 45,
    },
    'cat-terbrengsek': {
      'mem-napi': 96,
      'mem-gilang': 85,
      'mem-faiz': 79,
      'mem-irul': 72,
      'mem-raga': 66,
      'mem-radit': 59,
      'mem-papit': 53,
      'mem-yoga': 46,
      'mem-suryo': 40,
      'mem-azka': 33,
    },
    'cat-tersedih': {
      'mem-yoga': 91,
      'mem-suryo': 84,
      'mem-irul': 78,
      'mem-papit': 73,
      'mem-azka': 67,
      'mem-radit': 61,
      'mem-raga': 55,
      'mem-faiz': 49,
      'mem-napi': 42,
      'mem-gilang': 36,
    },
    'cat-terbucin': {
      'mem-faiz': 93,
      'mem-papit': 87,
      'mem-radit': 80,
      'mem-azka': 74,
      'mem-yoga': 68,
      'mem-suryo': 62,
      'mem-raga': 57,
      'mem-irul': 51,
      'mem-gilang': 45,
      'mem-napi': 39,
    },
  };

  const previousRanks: Record<string, Record<string, number>> = {
    'cat-ternakal': {
      'mem-gilang': 1,
      'mem-napi': 3,
      'mem-raga': 2,
      'mem-radit': 4,
      'mem-faiz': 5,
      'mem-irul': 6,
      'mem-papit': 7,
      'mem-yoga': 8,
      'mem-suryo': 9,
      'mem-azka': 10,
    },
    'cat-terbaik': {
      'mem-azka': 1,
      'mem-suryo': 2,
      'mem-yoga': 4,
      'mem-papit': 3,
      'mem-radit': 5,
      'mem-faiz': 6,
      'mem-irul': 7,
      'mem-raga': 8,
      'mem-napi': 9,
      'mem-gilang': 10,
    },
    'cat-terkeren': {
      'mem-radit': 2,
      'mem-faiz': 1,
      'mem-raga': 3,
      'mem-azka': 4,
      'mem-gilang': 5,
      'mem-yoga': 6,
      'mem-suryo': 7,
      'mem-napi': 8,
      'mem-papit': 9,
      'mem-irul': 10,
    },
    'cat-terbrengsek': {
      'mem-napi': 1,
      'mem-gilang': 2,
      'mem-faiz': 3,
      'mem-irul': 4,
      'mem-raga': 5,
      'mem-radit': 6,
      'mem-papit': 7,
      'mem-yoga': 8,
      'mem-suryo': 9,
      'mem-azka': 10,
    },
    'cat-tersedih': {
      'mem-yoga': 2,
      'mem-suryo': 1,
      'mem-irul': 3,
      'mem-papit': 4,
      'mem-azka': 5,
      'mem-radit': 6,
      'mem-raga': 7,
      'mem-faiz': 8,
      'mem-napi': 9,
      'mem-gilang': 10,
    },
    'cat-terbucin': {
      'mem-faiz': 1,
      'mem-papit': 3,
      'mem-radit': 2,
      'mem-azka': 4,
      'mem-yoga': 5,
      'mem-suryo': 6,
      'mem-raga': 7,
      'mem-irul': 8,
      'mem-gilang': 9,
      'mem-napi': 10,
    },
  };

  const archives: ArchiveEdition[] = [
    {
      id: 'arc-pembuka-terkeren',
      categoryId: 'cat-terkeren',
      categoryName: 'Cowo Terkeren',
      label: 'Edisi Pembuka · Arsip Awal',
      savedAt: now,
      topEntries: [
        {
          memberId: 'mem-faiz',
          name: 'Faiz',
          nickname: 'Faiz',
          avatarUrl: members[3].avatarUrl,
          score: 89,
          rank: 1,
        },
        {
          memberId: 'mem-radit',
          name: 'Radit',
          nickname: 'Radit',
          avatarUrl: members[0].avatarUrl,
          score: 84,
          rank: 2,
        },
        {
          memberId: 'mem-raga',
          name: 'Raga',
          nickname: 'Raga',
          avatarUrl: members[5].avatarUrl,
          score: 78,
          rank: 3,
        },
      ],
    },
  ];

  return {
    circle: {
      name: 'penjajaha1',
      tagline:
        'Berawal dari satu SMA di MAN 2 Kota Bekasi, tumbuh lewat obrolan panjang di Warti setiap pulang sekolah.',
      description:
        'Tempat di mana seragam masih melekat, tawa paling jujur pecah, dan cerita random yang nggak pernah masuk buku tahunan lahir begitu saja. Ini adalah rumah arsip kebersamaan sekaligus papan klasemen resmi circle penjajaha1.',
      school: 'MAN 2 Kota Bekasi',
      established: 'EST. 2022',
      basecamp: 'Warti · Tiap Pulang Sekolah',
      instagram: '@penjajaha1',
      logoUrl: '/logo-penjajaha1.jpg',
      coverImageUrl: '/hero-collage.jpg',
      coverCaption: 'Arsip Kebersamaan · MAN 2 Kota Bekasi & Tongkrongan Warti',
    },
    gallery,
    members,
    categories,
    scores,
    previousRanks,
    archives,
    adminEmail: 'penjajaha1@gmail.com',
    adminPassword: 'arekarek',
    lastUpdated: now,
  };
}
