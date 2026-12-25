import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, Crown, Instagram } from 'lucide-react';
import type { Category, CircleProfile, GallerySlide, Member, RankedMember } from '../types';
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

  // Subtle scroll parallax for Hero Photo Card
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroImageParallaxY = useTransform(scrollYProgress, [0, 1], [0, 26]);

  // Subtle desktop-only 3D tilt for Hero Photo Card (disabled on touch / reduced-motion)
  const [canHoverTilt, setCanHoverTilt] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCanHoverTilt(fineHover.matches && !reducedMotion.matches);
    sync();
    fineHover.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      fineHover.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  const handleHeroTiltMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canHoverTilt) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({
        rx: Number((-py * 5).toFixed(2)),
        ry: Number((px * 6).toFixed(2)),
      });
    },
    [canHoverTilt]
  );

  const handleHeroTiltLeave = useCallback(() => {
    setTilt({ rx: 0, ry: 0 });
  }, []);

  // Zero-rerender cursor spotlight for Section 03 cards (desktop fine-pointer only)
  const handleSpotlightMove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!canHoverTilt) return;
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    },
    [canHoverTilt]
  );

  return (
    <div className="flex flex-col gap-14 pb-10 sm:gap-20 lg:gap-24">
      {/* HERO — Cerita MAN 2 Kota Bekasi (EST. 2022) & Warti + Kolase Foto */}
      <section ref={heroSectionRef} className="pt-1 sm:pt-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
          className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DE] pb-3.5 sm:mb-6"
        >
          <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#6E6E68] uppercase sm:text-[11px]">
            {circle.school} · {circle.established} — {circle.basecamp}
          </span>
          {circleIgUrl && (
            <a
              href={circleIgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group font-mono-label inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816]"
            >
              <Instagram className="h-3.5 w-3.5" />
              {circleIgHandle}
              <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          )}
        </motion.div>

        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left: Story & Intro with Fast, Natural Staggered Entrance */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.04, ease: EASE_EDITORIAL }}
              className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DFDFD8] bg-white px-3 py-1"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#214434]" />
              <span className="font-mono-label text-[10px] font-semibold tracking-wider text-[#214434] uppercase sm:text-[11px]">
                Circle {circle.name} · {circle.established}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.09, ease: EASE_EDITORIAL }}
              className="font-display text-[28px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#181816] sm:text-4xl lg:text-[42px]"
            >
              {circle.tagline}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.14, ease: EASE_EDITORIAL }}
              className="mt-4 max-w-xl text-sm leading-relaxed text-[#5F5F5A] sm:text-[15px]"
            >
              {circle.description}
            </motion.p>

            {/* Quick Facts Strip */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.19, ease: EASE_EDITORIAL }}
              className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E4E4DE] py-3.5 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-x-6"
            >
              <div>
                <span className="font-mono-label block text-[10px] tracking-widest text-[#82827B] uppercase">
                  Asal Sekolah
                </span>
                <span className="font-semibold text-[#181816]">{circle.school}</span>
              </div>
              <span className="hidden h-6 w-px bg-[#E4E4DE] sm:inline-block" />
              <div>
                <span className="font-mono-label block text-[10px] tracking-widest text-[#82827B] uppercase">
                  Berdiri
                </span>
                <span className="font-semibold text-[#181816]">{circle.established}</span>
              </div>
              <span className="hidden h-6 w-px bg-[#E4E4DE] sm:inline-block" />
              <div className="col-span-2 sm:col-span-1">
                <span className="font-mono-label block text-[10px] tracking-widest text-[#82827B] uppercase">
                  Basecamp Wajib
                </span>
                <span className="font-semibold text-[#181816]">{circle.basecamp}</span>
              </div>
            </motion.div>

            {/* CTA Buttons with Calm Micro-Interactions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.24, ease: EASE_EDITORIAL }}
              className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3"
            >
              <button
                type="button"
                onClick={() => onGoToLeaderboard()}
                className="group inline-flex items-center gap-2 rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-[#F4F4F0] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#2A2A26] hover:shadow-[0_10px_22px_-12px_rgba(24,24,22,0.55)] active:scale-[0.98] sm:px-6 sm:py-3"
              >
                <span>Lihat Klasemen Resmi</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              <button
                type="button"
                onClick={onGoToWarga}
                className="group inline-flex items-center gap-2 rounded-full border border-[#D4D4CC] bg-white px-5 py-2.5 text-sm font-semibold text-[#181816] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#181816] hover:bg-[#FAF9F5] active:scale-[0.98] sm:py-3"
              >
                <span>Lihat Wajah Warga</span>
              </button>
              {circleIgUrl && (
                <a
                  href={circleIgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#181816] transition-all duration-200 hover:border-[#181816] hover:bg-white active:scale-[0.98] sm:py-3"
                >
                  <Instagram className="h-4 w-4" />
                  {circleIgHandle}
                </a>
              )}
            </motion.div>
          </div>

          {/* Right: Kolase Kebersamaan with Subtle Scroll Parallax + Desktop 3D Tilt */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.16, ease: EASE_EDITORIAL }}
            className="lg:col-span-6"
            style={{ perspective: canHoverTilt ? 1100 : undefined }}
          >
            <div
              onMouseMove={handleHeroTiltMove}
              onMouseLeave={handleHeroTiltLeave}
              style={
                canHoverTilt
                  ? {
                      transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                      transition:
                        tilt.rx === 0 && tilt.ry === 0
                          ? 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)'
                          : 'transform 0.14s ease-out',
                      willChange: 'transform',
                    }
                  : undefined
              }
              className="overflow-hidden rounded-3xl border border-[#E4E4DE] bg-white p-2.5 shadow-[0_18px_40px_-28px_rgba(24,24,22,0.28)] sm:p-3"
            >
              {circle.coverImageUrl ? (
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#EAEAE4]">
                  <motion.img
                    src={circle.coverImageUrl}
                    alt={`Kebersamaan ${circle.name} ${circle.school}`}
                    style={{ y: heroImageParallaxY }}
                    className="h-full w-full scale-[1.06] object-cover will-change-transform"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl bg-[#ECECE6] text-xs text-[#73736D]">
                  Belum ada foto kolase beranda
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-2 px-1.5 pb-0.5">
                <span className="truncate text-xs font-medium text-[#4A4A46]">
                  {circle.coverCaption || `Kebersamaan ${circle.name}`}
                </span>
                <span className="font-mono-label shrink-0 text-[10px] tracking-wider text-[#84847E] uppercase">
                  {members.length} Warga
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 01: Foto Kebersamaan */}
      <GalleryCarousel slides={gallery} />

      {/* SECTION 02: Cuplikan Wajah Warga — Staggered Scroll Reveal + Clean Hover */}
      <section>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="mb-6 flex flex-col justify-between gap-2 border-b border-[#E4E4DE] pb-4 sm:mb-7 sm:flex-row sm:items-end"
        >
          <div>
            <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
              02 / Warga Circle
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#181816] sm:text-4xl">
              Wajah-wajah di {circle.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToWarga}
            className="group inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816] sm:self-auto"
          >
            Lihat semua {members.length} Warga
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </motion.div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {members.slice(0, 5).map((m, idx) => {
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
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.4,
                  delay: idx * 0.055,
                  ease: EASE_EDITORIAL,
                }}
                className="warga-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E4E4DE] bg-white p-2.5 text-left focus:outline-none sm:rounded-3xl sm:p-3"
              >
                <div className="warga-avatar-zoom relative overflow-hidden rounded-xl bg-[#ECECE6] sm:rounded-2xl">
                  <MemberAvatar
                    src={m.avatarUrl}
                    name={m.name}
                    tone={m.tone}
                    className="aspect-[4/4.6] w-full"
                    roundedClassName="rounded-xl sm:rounded-2xl"
                  />
                  <span className="font-mono-label absolute top-2 left-2 rounded-full bg-[#F4F4F0]/90 px-2 py-0.5 text-[9px] font-semibold text-[#181816]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="px-1 pt-2.5 pb-0.5">
                  <div className="truncate font-display text-base font-bold text-[#181816]">
                    {m.nickname}
                  </div>
                  <div className="truncate text-[11px] text-[#73736D]">
                    {titles[0] ? `#1 ${titles[0]}` : m.role || m.name}
                  </div>
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="warga-ig-handle font-mono-label mt-1.5 inline-flex max-w-full items-center gap-1 truncate rounded-full border border-transparent px-1.5 py-0.5 -ml-1.5 text-[10px] font-medium text-[#52524D] transition-colors duration-200 hover:text-[#181816]"
                    >
                      <Instagram className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{igHandle}</span>
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 03: Ringkasan Pemegang Takhta Tiap Kategori — Cursor Spotlight + Natural Lift */}
      <section>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          className="mb-6 flex flex-col justify-between gap-2 border-b border-[#E4E4DE] pb-4 sm:mb-7 sm:flex-row sm:items-end"
        >
          <div>
            <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
              03 / Klasemen Singkat
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#181816] sm:text-4xl">
              Peringkat #1 Saat Ini
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onGoToLeaderboard()}
            className="group inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816] sm:self-auto"
          >
            Buka semua klasemen
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </motion.div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {categories.map((cat, idx) => {
            const top = getRankedMembers(cat.id)[0];
            return (
              <motion.button
                key={cat.id}
                type="button"
                onClick={() => onGoToLeaderboard(cat.id)}
                onMouseMove={handleSpotlightMove}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.36,
                  delay: (idx % 3) * 0.05,
                  ease: EASE_EDITORIAL,
                }}
                className="spotlight-card group flex flex-col justify-between rounded-3xl border border-[#E4E4DE] bg-white p-5 text-left active:scale-[0.99]"
              >
                <div className="relative z-10 w-full">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#7E7E78] uppercase">
                      CAT {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#9A9A93] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#181816]" />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#181816]">
                    {cat.name}
                  </h3>
                </div>

                {top ? (
                  <div className="relative z-10 mt-5 flex w-full items-center gap-3 border-t border-[#EFEFEA] pt-4">
                    <div className="relative shrink-0">
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#181816] text-[#E3C068] shadow-xs"
                      >
                        <Crown className="h-3 w-3" />
                      </span>
                      <MemberAvatar
                        src={top.avatarUrl}
                        name={top.name}
                        tone={top.tone}
                        className="h-11 w-11 ring-1 ring-[#E3C068]/70"
                        roundedClassName="rounded-xl"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-sm font-bold text-[#181816]">
                        {top.nickname}
                      </div>
                      <div className="font-mono-label text-[11px] text-[#7A7A73]">
                        #1 · {top.score} pts
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="relative z-10 mt-5 text-xs text-[#888882]">Belum ada data</p>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
