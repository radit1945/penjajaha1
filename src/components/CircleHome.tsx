import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { ArrowUpRight, Crown, Instagram, Plus, Quote } from 'lucide-react';
import type { Category, CircleProfile, GallerySlide, Member, RankedMember } from '../types';
import { buildMarqueeQuotes, stripCircleLabel } from '../data/quotes';
import { formatInstagramHandle, getInstagramUrl } from '../utils/social';
import { MemberAvatar } from './MemberAvatar';
import { GalleryCarousel } from './GalleryCarousel';

interface CircleHomeProps {
  circle: CircleProfile;
  gallery: GallerySlide[];
  members: Member[];
  categories: Category[];
  memberTitles: Record<string, string[]>;
  getRankedMembers: (categoryId: string) => RankedMember[];
  onGoToLeaderboard: (categoryId?: string) => void;
  onGoToWarga: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

interface EditorialCounterProps {
  target: number;
  pad?: number;
  suffix?: string;
}

function EditorialCountUp({ target, pad = 0, suffix = '' }: EditorialCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setValue(target);
      return;
    }

    const startTime = performance.now();
    const duration = target > 100 ? 900 : 650;
    const startVal = target > 100 ? Math.max(0, target - 42) : 0;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = Math.round(startVal + (target - startVal) * eased);
      setValue(next);
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, target]);

  const formatted = pad > 0 ? String(value).padStart(pad, '0') : String(value);
  return (
    <span ref={ref} className="tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}

const ACCORDION_ITEMS = [
  {
    id: 'acc-warti',
    question: 'Dari mana awal mula tongkrongan Warti?',
    answer:
      'Semuanya berawal dari satu sekolah di MAN 2 Kota Bekasi sejak 2022. Sehabis bel pulang berbunyi, seragam belum sempat ganti, Warti jadi titik kumpul wajib buat ngobrol random, bercanda, sampai pulang sore.',
  },
  {
    id: 'acc-klasemen',
    question: 'Bagaimana peringkat resmi klasemen ditentukan?',
    answer:
      'Setiap kategori klasemen diperbarui berkala oleh admin berdasarkan hasil vote Instagram @penjajaha1 serta rekap catatan lapangan tongkrongan. Perubahan posisi naik-turun otomatis tercatat setiap pembaruan.',
  },
  {
    id: 'acc-share',
    question: 'Bisa bagikan Top 3 klasemen ke Instagram Story?',
    answer:
      'Bisa banget. Masuk ke halaman Klasemen, pilih kategori yang kamu mau, lalu tekan tombol "Share IG Story". Kamu bisa pilih format Story Card (9:16) atau Stiker Transparan yang mengambang di atas foto/video tongkrongan.',
  },
];

export function CircleHome({
  circle,
  gallery,
  members,
  categories,
  memberTitles,
  getRankedMembers,
  onGoToLeaderboard,
  onGoToWarga,
}: CircleHomeProps) {
  const circleIgUrl = getInstagramUrl(circle.instagram);
  const circleIgHandle = formatInstagramHandle(circle.instagram);
  const cleanDescription = useMemo(
    () => stripCircleLabel(circle.description),
    [circle.description]
  );
  const cleanTagline = useMemo(() => stripCircleLabel(circle.tagline), [circle.tagline]);

  // Extract numeric establishment year (default 2022)
  const establishedYear = useMemo(() => {
    const match = circle.established.match(/\d{4}/);
    return match ? Number(match[0]) : 2022;
  }, [circle.established]);

  // Marquee speech-bubble quotes
  const marqueeQuotes = useMemo(() => buildMarqueeQuotes(members), [members]);

  // Section 03 Interactive Pill Switcher state ('all' or a specific categoryId)
  const [selectedTab, setSelectedTab] = useState<string>('all');

  // Accordion open state (first open by default for immediate editorial warmth)
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(ACCORDION_ITEMS[0].id);

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === selectedTab) ?? null,
    [categories, selectedTab]
  );

  return (
    <div className="flex flex-col">
      {/* ===================================================================== */}
      {/* BLOCK 1 (WARM CREAM) — HERO EDITORIAL ASIMETRIS & STAGGERED ENTRANCE  */}
      {/* ===================================================================== */}
      <section className="w-full bg-[#FAF4E6] pt-6 pb-14 sm:pt-10 sm:pb-20 lg:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          {/* Editorial Top Issue Line */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            className="mb-7 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#193326] pb-3.5 sm:mb-10"
          >
            <span className="font-mono-label text-[10px] font-semibold tracking-[0.16em] text-[#193326] uppercase sm:text-[11px]">
              {circle.school} · {circle.established} — {circle.basecamp}
            </span>
            {circleIgUrl && (
              <a
                href={circleIgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-dotted-link font-mono-label gap-1.5 text-[11px] font-semibold text-[#193326]"
              >
                <Instagram className="h-3.5 w-3.5 text-[#D6453A]" />
                <span>{circleIgHandle}</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </motion.div>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Chunky Display Headline + Warm Serif Intro + Tactile CTAs */}
            <div className="lg:col-span-6">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05, ease: EASE_EDITORIAL }}
                className="mb-4 inline-flex items-center gap-2 rounded-md border-2 border-[#193326] bg-[#FFFDF7] px-3 py-1 shadow-[3px_3px_0_#C6923A]"
              >
                <span className="h-2 w-2 rounded-full bg-[#D6453A]" />
                <span className="font-mono-label text-[10px] font-bold tracking-[0.16em] text-[#193326] uppercase sm:text-[11px]">
                  {circle.name} · {circle.established}
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.56, delay: 0.12, ease: EASE_EDITORIAL }}
                className="font-display text-[32px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#193326] sm:text-5xl lg:text-[52px]"
              >
                {cleanTagline}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.54, delay: 0.19, ease: EASE_EDITORIAL }}
                className="font-editorial mt-5 max-w-xl text-base leading-relaxed text-[#364F41] sm:text-[18px]"
              >
                {cleanDescription}
              </motion.p>

              {/* Editorial Meta Facts Strip */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.25, ease: EASE_EDITORIAL }}
                className="mt-6 grid grid-cols-2 gap-4 border-y-2 border-[#193326]/20 py-4 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-x-7"
              >
                <div>
                  <span className="font-mono-label block text-[10px] font-semibold tracking-widest text-[#C6923A] uppercase">
                    Asal Sekolah
                  </span>
                  <span className="mt-0.5 block font-display text-sm font-bold text-[#193326]">
                    {circle.school}
                  </span>
                </div>
                <span className="hidden h-7 w-[2px] bg-[#193326]/15 sm:inline-block" />
                <div>
                  <span className="font-mono-label block text-[10px] font-semibold tracking-widest text-[#C6923A] uppercase">
                    Berdiri
                  </span>
                  <span className="mt-0.5 block font-display text-sm font-bold text-[#193326]">
                    {circle.established}
                  </span>
                </div>
                <span className="hidden h-7 w-[2px] bg-[#193326]/15 sm:inline-block" />
                <div className="col-span-2 sm:col-span-1">
                  <span className="font-mono-label block text-[10px] font-semibold tracking-widest text-[#C6923A] uppercase">
                    Basecamp Wajib
                  </span>
                  <span className="mt-0.5 block font-display text-sm font-bold text-[#193326]">
                    {circle.basecamp}
                  </span>
                </div>
              </motion.div>

              {/* Tactile Hard-Offset CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.31, ease: EASE_EDITORIAL }}
                className="mt-7 flex flex-wrap items-center gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onGoToLeaderboard()}
                  className="tactile-btn-forest inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold tracking-tight sm:px-6 sm:py-3.5"
                >
                  <span>Lihat Klasemen Resmi</span>
                  <ArrowUpRight className="h-4 w-4 text-[#C6923A]" />
                </button>
                <button
                  type="button"
                  onClick={onGoToWarga}
                  className="tactile-btn-cream inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold tracking-tight sm:py-3.5"
                >
                  <span>Lihat Wajah Warga</span>
                </button>
              </motion.div>
            </div>

            {/* Right Column: Layered Retro-Print Stacked Photo Frame */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.22, ease: EASE_EDITORIAL }}
              className="lg:col-span-6"
            >
              <div className="relative mx-auto max-w-xl lg:max-w-none">
                {/* Back stacked print sheet (Ochre / Deep Forest offset card) */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-2xl border-2 border-[#193326] bg-[#193326] sm:translate-x-3.5 sm:translate-y-3.5"
                />
                <div
                  aria-hidden="true"
                  className="absolute -top-2.5 -right-2.5 hidden h-16 w-16 rounded-full border-2 border-[#193326] bg-[#C6923A] sm:flex sm:items-center sm:justify-center"
                >
                  <span className="font-mono-label -rotate-12 text-center text-[9px] leading-tight font-bold text-[#10241A] uppercase">
                    ARSIP
                    <br />
                    2022
                  </span>
                </div>

                {/* Main Editorial Photo Card */}
                <div className="relative overflow-hidden rounded-2xl border-2 border-[#193326] bg-[#FFFDF7] p-2.5 sm:p-3.5">
                  {circle.coverImageUrl ? (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#193326]/20 bg-[#E6DCC6]">
                      <img
                        src={circle.coverImageUrl}
                        alt={`Kebersamaan ${circle.name} ${circle.school}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-[#EDE4D0] text-xs text-[#5A7164]">
                      Belum ada foto kolase beranda
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 px-1 pb-0.5">
                    <span className="font-editorial truncate text-xs italic text-[#2F473A] sm:text-sm">
                      {circle.coverCaption || `Kebersamaan ${circle.name}`}
                    </span>
                    <span className="font-mono-label shrink-0 rounded border border-[#193326]/20 bg-[#FAF4E6] px-2 py-0.5 text-[10px] font-bold text-[#193326] uppercase">
                      {members.length} Warga
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 2 (DEEP FOREST GREEN) — BIG EDITORIAL NUMBERS WITH COUNT-UP     */}
      {/* ===================================================================== */}
      <section className="w-full border-y-2 border-[#10241A] bg-[#193326] py-10 text-[#FAF4E6] sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
            <div className="border-l-2 border-[#C6923A] pl-4">
              <div className="font-display text-4xl font-extrabold tracking-[-0.04em] text-[#FAF4E6] sm:text-6xl">
                <EditorialCountUp target={establishedYear} />
              </div>
              <p className="font-mono-label mt-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#C6923A] uppercase sm:text-[11px]">
                Tahun Berdiri · MAN 2
              </p>
            </div>

            <div className="border-l-2 border-[#D6453A] pl-4">
              <div className="font-display text-4xl font-extrabold tracking-[-0.04em] text-[#FAF4E6] sm:text-6xl">
                <EditorialCountUp target={members.length} pad={2} />
              </div>
              <p className="font-mono-label mt-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#C7D6CD] uppercase sm:text-[11px]">
                Warga {circle.name}
              </p>
            </div>

            <div className="border-l-2 border-[#C6923A] pl-4">
              <div className="font-display text-4xl font-extrabold tracking-[-0.04em] text-[#FAF4E6] sm:text-6xl">
                <EditorialCountUp target={gallery.length} pad={2} />
              </div>
              <p className="font-mono-label mt-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#C7D6CD] uppercase sm:text-[11px]">
                Arsip Momen Warti
              </p>
            </div>

            <div className="border-l-2 border-[#D6453A] pl-4">
              <div className="font-display text-4xl font-extrabold tracking-[-0.04em] text-[#FAF4E6] sm:text-6xl">
                <EditorialCountUp target={categories.length} pad={2} />
              </div>
              <p className="font-mono-label mt-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#C7D6CD] uppercase sm:text-[11px]">
                Kategori Klasemen
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 3 (WARM CREAM) — 01 ARSIP MOMEN & TONGKRONGAN (INTERACTIVE)     */}
      {/* ===================================================================== */}
      <section className="w-full bg-[#FAF4E6] py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <GalleryCarousel slides={gallery} />
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 4 (DEEP FOREST GREEN) — INFINITE MARQUEE SPEECH-BUBBLE CARDS    */}
      {/* ===================================================================== */}
      <section className="w-full overflow-x-hidden border-y-2 border-[#10241A] bg-[#193326] py-14 text-[#FAF4E6] sm:py-20">
        <div className="mx-auto mb-8 max-w-6xl px-4 sm:mb-10 sm:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
                Suara Warti · {circle.name}
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#FAF4E6] sm:text-5xl">
                Celetukan &amp; Catatan Tongkrongan
              </h2>
            </div>
            <p className="font-editorial max-w-sm text-sm text-[#C7D6CD] sm:text-right sm:text-base">
              Potongan ciri khas dan obrolan random anak-anak {circle.name} di bangku Warti.
            </p>
          </div>
        </div>

        {/* Desktop: Seamless CSS Infinite Marquee (auto-pauses on hover, zero page overflow) */}
        <div className="marquee-viewport hidden overflow-hidden py-4 md:block">
          <div className="marquee-track gap-6 pr-6">
            {[...marqueeQuotes, ...marqueeQuotes].map((item, i) => (
              <article
                key={`${item.id}-${i}`}
                className="flex w-[320px] shrink-0 flex-col lg:w-[350px]"
              >
                <div
                  className={`speech-bubble flex min-h-[156px] flex-col justify-between rounded-2xl p-5 ${
                    item.accent === 'terracotta' ? 'speech-bubble-terracotta' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-md border border-[#193326] ${
                        item.accent === 'terracotta'
                          ? 'bg-[#D6453A] text-[#FAF4E6]'
                          : 'bg-[#C6923A] text-[#10241A]'
                      }`}
                    >
                      <Quote className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-mono-label text-[10px] font-semibold tracking-wider text-[#5A7164] uppercase">
                      {item.meta}
                    </span>
                  </div>
                  <p className="font-editorial text-[15px] leading-relaxed italic text-[#193326]">
                    {item.quote}
                  </p>
                </div>
                <div className="mt-5 pl-3">
                  <span className="font-display text-sm font-extrabold tracking-tight text-[#FAF4E6]">
                    — {item.author}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Mobile: Smooth Touch-Swipeable Horizontal Speech-Bubble Strip (zero page overflow) */}
        <div className="no-scrollbar flex snap-x gap-4 overflow-x-auto px-4 py-4 md:hidden">
          {marqueeQuotes.map((item) => (
            <article key={item.id} className="flex w-[275px] shrink-0 snap-start flex-col">
              <div
                className={`speech-bubble flex min-h-[146px] flex-col justify-between rounded-2xl p-4 ${
                  item.accent === 'terracotta' ? 'speech-bubble-terracotta' : ''
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#193326] ${
                      item.accent === 'terracotta'
                        ? 'bg-[#D6453A] text-[#FAF4E6]'
                        : 'bg-[#C6923A] text-[#10241A]'
                    }`}
                  >
                    <Quote className="h-3 w-3" />
                  </span>
                  <span className="font-mono-label truncate text-[10px] font-semibold tracking-wider text-[#5A7164] uppercase">
                    {item.meta}
                  </span>
                </div>
                <p className="font-editorial text-sm leading-relaxed italic text-[#193326]">
                  {item.quote}
                </p>
              </div>
              <div className="mt-5 pl-3">
                <span className="font-display text-xs font-extrabold tracking-tight text-[#FAF4E6]">
                  — {item.author}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 5 (WARM CREAM) — 02 WAJAH-WAJAH DI PENJAJAHA1 (SPLIT STICKY)    */}
      {/* ===================================================================== */}
      <section className="w-full bg-[#FAF4E6] py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Column: Sticky Editorial Intro on Desktop */}
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
              >
                <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#D6453A] uppercase">
                  02 / Warga {circle.name}
                </span>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] text-[#193326] sm:text-5xl">
                  Wajah-wajah di {circle.name}
                </h2>
                <p className="font-editorial mt-4 text-base leading-relaxed text-[#3B5245]">
                  Kenalan sama {members.length} personel lengkap tongkrongan Warti. Klik username
                  Instagram untuk langsung mampir, atau buka direktori lengkap buat cek rekam
                  peringkat masing-masing.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onGoToWarga}
                    className="tactile-btn-forest inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
                  >
                    <span>Direktori {members.length} Warga</span>
                    <ArrowUpRight className="h-4 w-4 text-[#C6923A]" />
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Right Column: Scrollable Staggered Tactile Warga Cards */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                {members.map((m, idx) => {
                  const titles = memberTitles[m.id] ?? [];
                  const igUrl = getInstagramUrl(m.instagram);
                  const igHandle = formatInstagramHandle(m.instagram);
                  return (
                    <motion.div
                      key={m.id}
                      role="button"
                      tabIndex={0}
                      onClick={onGoToWarga}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onGoToWarga();
                        }
                      }}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: 0.44,
                        delay: (idx % 3) * 0.06,
                        ease: EASE_EDITORIAL,
                      }}
                      className="warga-print-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl p-2.5 text-left focus:outline-none sm:p-3"
                    >
                      <div className="warga-avatar-zoom relative overflow-hidden rounded-xl border border-[#193326]/20 bg-[#EAE0CA]">
                        <MemberAvatar
                          src={m.avatarUrl}
                          name={m.name}
                          tone={m.tone}
                          className="aspect-[4/4.5] w-full"
                          roundedClassName="rounded-xl"
                        />
                        <span className="font-mono-label absolute top-2 left-2 rounded-md border border-[#193326] bg-[#FAF4E6] px-1.5 py-0.5 text-[9px] font-bold text-[#193326]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {titles[0] && (
                          <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full border border-[#193326] bg-[#C6923A] text-[#10241A]">
                            <Crown className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col px-0.5 pt-3 pb-0.5">
                        <div className="truncate font-display text-base font-extrabold tracking-tight text-[#193326] sm:text-lg">
                          {m.nickname}
                        </div>
                        <div className="font-editorial truncate text-xs text-[#4C6456]">
                          {titles[0] ? `#1 ${titles[0]}` : m.role || m.name}
                        </div>

                        {igUrl && (
                          <div className="mt-auto pt-2.5">
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="warga-ig-pill font-mono-label inline-flex max-w-full items-center gap-1 truncate rounded-md border border-[#193326]/25 bg-[#FAF4E6] px-2 py-1 text-[10px] font-semibold text-[#193326] transition-colors"
                            >
                              <Instagram className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{igHandle}</span>
                            </a>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 6 (DEEP FOREST GREEN) — 03 KLASEMEN SINGKAT + PILL SWITCHER     */}
      {/* ===================================================================== */}
      <section className="w-full border-y-2 border-[#10241A] bg-[#193326] py-14 text-[#FAF4E6] sm:py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            className="mb-7 flex flex-col justify-between gap-4 border-b-2 border-[#2C523E] pb-5 sm:flex-row sm:items-end"
          >
            <div>
              <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
                03 / Klasemen Singkat
              </span>
              <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#FAF4E6] sm:text-5xl">
                Peringkat #1 Saat Ini
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                onGoToLeaderboard(selectedTab === 'all' ? undefined : selectedTab)
              }
              className="tactile-btn-ochre inline-flex items-center gap-2 self-start rounded-xl px-5 py-2.5 text-xs font-extrabold tracking-wide uppercase sm:self-auto"
            >
              <span>Buka Klasemen Lengkap</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </motion.div>

          {/* Interactive Pill Switcher with Smooth Sliding Active Indicator */}
          <div className="mb-7 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTab('all')}
              className={`relative rounded-lg border-2 px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                selectedTab === 'all'
                  ? 'border-[#FAF4E6] text-[#193326]'
                  : 'border-[#2E5742] bg-[#142A1F] text-[#D7E3DC] hover:border-[#C6923A] hover:text-[#FAF4E6]'
              }`}
            >
              {selectedTab === 'all' && (
                <motion.span
                  layoutId="home-klasemen-pill"
                  transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  className="absolute inset-0 rounded-[6px] bg-[#FAF4E6]"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">Semua Kategori</span>
            </button>

            {categories.map((cat) => {
              const active = selectedTab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedTab(cat.id)}
                  className={`relative rounded-lg border-2 px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? 'border-[#FAF4E6] text-[#193326]'
                      : 'border-[#2E5742] bg-[#142A1F] text-[#D7E3DC] hover:border-[#C6923A] hover:text-[#FAF4E6]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-klasemen-pill"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-[6px] bg-[#FAF4E6]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Snappy Card Grid */}
          <AnimatePresence mode="wait">
            {selectedTab === 'all' ? (
              <motion.div
                key="tab-all"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: EASE_EDITORIAL }}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5"
              >
                {categories.map((cat, idx) => {
                  const top = getRankedMembers(cat.id)[0];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onGoToLeaderboard(cat.id)}
                      className="dark-print-card group flex flex-col justify-between rounded-2xl p-5 text-left"
                    >
                      <div className="w-full">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-label text-[10px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
                            CAT {String(idx + 1).padStart(2, '0')}
                          </span>
                          <ArrowUpRight className="h-4 w-4 text-[#9CB8A8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FAF4E6]" />
                        </div>
                        <h3 className="mt-2 font-display text-xl font-extrabold tracking-tight text-[#FAF4E6]">
                          {cat.name}
                        </h3>
                      </div>

                      {top ? (
                        <div className="mt-5 flex w-full items-center gap-3.5 border-t border-[#2E5742] pt-4">
                          <div className="relative shrink-0">
                            <span
                              aria-hidden="true"
                              className="absolute -top-2 -right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-[#10241A] bg-[#C6923A] text-[#10241A]"
                            >
                              <Crown className="h-3 w-3" />
                            </span>
                            <MemberAvatar
                              src={top.avatarUrl}
                              name={top.name}
                              tone={top.tone}
                              className="h-12 w-12 ring-2 ring-[#C6923A]"
                              roundedClassName="rounded-xl"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-display text-base font-extrabold text-[#FAF4E6]">
                              {top.nickname}
                            </div>
                            <div className="font-mono-label text-[11px] font-semibold text-[#C6923A]">
                              #1 · {top.score} pts
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-5 text-xs text-[#9CB8A8]">Belum ada data</p>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            ) : selectedCategoryObj ? (
              <motion.div
                key={`tab-${selectedCategoryObj.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: EASE_EDITORIAL }}
                className="flex flex-col gap-5"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
                  {getRankedMembers(selectedCategoryObj.id)
                    .slice(0, 3)
                    .map((entry) => {
                      const isFirst = entry.rank === 1;
                      const igHandle = formatInstagramHandle(entry.instagram);
                      return (
                        <div
                          key={entry.id}
                          onClick={() => onGoToLeaderboard(selectedCategoryObj.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onGoToLeaderboard(selectedCategoryObj.id);
                            }
                          }}
                          className={`flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-5 transition-transform duration-200 hover:-translate-y-1 ${
                            isFirst
                              ? 'border-[#C6923A] bg-[#FAF4E6] text-[#193326] shadow-[5px_5px_0_#C6923A]'
                              : 'border-[#355F49] bg-[#214031] text-[#FAF4E6] shadow-[4px_4px_0_#10241A]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono-label inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase ${
                                isFirst
                                  ? 'bg-[#193326] text-[#C6923A]'
                                  : entry.rank === 2
                                  ? 'bg-[#355F49] text-[#FAF4E6]'
                                  : 'bg-[#D6453A] text-[#FAF4E6]'
                              }`}
                            >
                              {isFirst && <Crown className="h-3 w-3" />}
                              #{String(entry.rank).padStart(2, '0')} · {selectedCategoryObj.name}
                            </span>
                          </div>

                          <div className="mt-5 flex items-center gap-3.5">
                            <MemberAvatar
                              src={entry.avatarUrl}
                              name={entry.name}
                              tone={entry.tone}
                              className={`h-16 w-16 ${
                                isFirst
                                  ? 'ring-2 ring-[#193326]'
                                  : 'ring-1 ring-[#FAF4E6]/30'
                              }`}
                              roundedClassName="rounded-xl"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-display text-xl font-extrabold tracking-tight">
                                {entry.nickname}
                              </div>
                              {igHandle && (
                                <div
                                  className={`font-mono-label truncate text-xs ${
                                    isFirst ? 'text-[#5A7164]' : 'text-[#C7D6CD]'
                                  }`}
                                >
                                  {igHandle}
                                </div>
                              )}
                            </div>
                          </div>

                          <div
                            className={`mt-5 flex items-baseline justify-between border-t pt-3 ${
                              isFirst ? 'border-[#193326]/15' : 'border-[#355F49]'
                            }`}
                          >
                            <span
                              className={`font-mono-label text-[10px] font-semibold uppercase ${
                                isFirst ? 'text-[#5A7164]' : 'text-[#9CB8A8]'
                              }`}
                            >
                              Skor Resmi
                            </span>
                            <span
                              className={`font-display text-3xl font-extrabold tabular-nums ${
                                isFirst ? 'text-[#193326]' : 'text-[#C6923A]'
                              }`}
                            >
                              {entry.score}{' '}
                              <span className="font-mono-label text-xs font-medium">pts</span>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOCK 7 (WARM CREAM) — SMOOTH EDITORIAL ACCORDION                     */}
      {/* ===================================================================== */}
      <section className="w-full bg-[#FAF4E6] py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.46, ease: EASE_EDITORIAL }}
            className="mb-7 text-left sm:mb-9"
          >
            <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#D6453A] uppercase">
              Catatan &amp; Aturan
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#193326] sm:text-4xl">
              Tentang Arsip &amp; Klasemen {circle.name}
            </h2>
          </motion.div>

          <div className="flex flex-col gap-3">
            {ACCORDION_ITEMS.map((item) => {
              const isOpen = openAccordionId === item.id;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border-2 border-[#193326] bg-[#FFFDF7] transition-shadow duration-300 ${
                    isOpen ? 'shadow-[4px_4px_0_#C6923A]' : 'shadow-none'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAccordionId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                  >
                    <span className="font-display text-base font-extrabold tracking-tight text-[#193326] sm:text-lg">
                      {item.question}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#193326] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen
                          ? 'rotate-45 bg-[#D6453A] text-[#FAF4E6]'
                          : 'rotate-0 bg-[#FAF4E6] text-[#193326]'
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>

                  <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p className="font-editorial border-t border-[#193326]/15 px-5 pt-3.5 pb-5 text-sm leading-relaxed text-[#364F41] sm:px-6 sm:text-base">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
