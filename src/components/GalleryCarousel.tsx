import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  X,
} from 'lucide-react';
import type { GallerySlide } from '../types';

interface GalleryCarouselProps {
  slides: GallerySlide[];
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

const FALLBACK_AURA_COLORS = [
  'rgba(196, 166, 114, 0.24)',
  'rgba(92, 126, 108, 0.22)',
  'rgba(130, 146, 168, 0.22)',
  'rgba(176, 132, 108, 0.22)',
  'rgba(164, 152, 118, 0.22)',
];

const auraColorCache = new Map<string, string>();

function extractSoftAuraColor(src: string, fallbackIndex: number): Promise<string> {
  const fallback = FALLBACK_AURA_COLORS[fallbackIndex % FALLBACK_AURA_COLORS.length];
  if (!src) return Promise.resolve(fallback);
  const cached = auraColorCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    const isLocal = src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:');
    if (!isLocal) img.crossOrigin = 'anonymous';

    const finish = (color: string) => {
      auraColorCache.set(src, color);
      resolve(color);
    };

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 12;
        canvas.height = 12;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return finish(fallback);
        ctx.drawImage(img, 0, 0, 12, 12);
        const { data } = ctx.getImageData(0, 0, 12, 12);
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 120) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count++;
        }
        if (count === 0) return finish(fallback);
        const avgR = Math.round((r / count) * 0.72 + 195 * 0.28);
        const avgG = Math.round((g / count) * 0.72 + 185 * 0.28);
        const avgB = Math.round((b / count) * 0.72 + 168 * 0.28);
        finish(`rgba(${avgR}, ${avgG}, ${avgB}, 0.26)`);
      } catch {
        finish(fallback);
      }
    };
    img.onerror = () => finish(fallback);
    img.src = src;
  });
}

export function GalleryCarousel({ slides }: GalleryCarouselProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHovering, setIsHovering] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [auraColor, setAuraColor] = useState<string>(FALLBACK_AURA_COLORS[0]);
  const [canShowCursorBadge, setCanShowCursorBadge] = useState(false);
  const [cursorBadgeVisible, setCursorBadgeVisible] = useState(false);

  const thumbStripRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cursorBadgeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setCanShowCursorBadge(fineHover.matches && !reduced.matches);
    sync();
    fineHover.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    return () => {
      fineHover.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
    };
  }, []);

  const handleStageMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canShowCursorBadge || !cursorBadgeRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button')) {
        if (cursorBadgeVisible) setCursorBadgeVisible(false);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      cursorBadgeRef.current.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0)`;
      if (!cursorBadgeVisible) setCursorBadgeVisible(true);
    },
    [canShowCursorBadge, cursorBadgeVisible]
  );

  const handleStageMouseLeave = useCallback(() => {
    setCursorBadgeVisible(false);
  }, []);

  const count = slides.length;
  const safeIndex = count > 0 ? Math.min(index, count - 1) : 0;
  const current = slides[safeIndex];

  const goTo = useCallback(
    (nextIdx: number) => {
      if (count === 0) return;
      const wrapped = ((nextIdx % count) + count) % count;
      setDirection(nextIdx >= safeIndex ? 1 : -1);
      setIndex(wrapped);
    },
    [count, safeIndex]
  );

  const next = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex]);
  const prev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex]);

  useEffect(() => {
    if (!current) return;
    let active = true;
    void extractSoftAuraColor(current.imageUrl, safeIndex).then((color) => {
      if (active) setAuraColor(color);
    });
    return () => {
      active = false;
    };
  }, [current, safeIndex]);

  useEffect(() => {
    const container = thumbStripRef.current;
    const activeBtn = thumbRefs.current[safeIndex];
    if (!container || !activeBtn) return;

    const targetLeft =
      activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.clientWidth / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [safeIndex, count]);

  useEffect(() => {
    if (isHovering || lightboxOpen || count <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((i) => (i + 1) % count);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isHovering, lightboxOpen, count]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, next, prev]);

  if (count === 0 || !current) {
    return null;
  }

  const hasText = Boolean(current.title.trim() || current.caption.trim());

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Header — Clean title & smoothly animated slide counter only */}
      <div className="mb-5 flex items-end justify-between gap-3 border-b border-[#E4E4DE] pb-4 sm:mb-6">
        <div>
          <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
            01 / Foto Kebersamaan
          </span>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#181816] sm:text-4xl">
            Arsip Momen & Tongkrongan
          </h2>
        </div>

        <div className="font-mono-label inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#6B6B65] tabular-nums">
          <span className="relative inline-flex h-5 w-6 items-center justify-end overflow-hidden text-[#181816]">
            <AnimatePresence initial={false} mode="popLayout" custom={direction}>
              <motion.span
                key={safeIndex}
                custom={direction}
                initial={{ y: direction > 0 ? 12 : -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: direction > 0 ? -12 : 12, opacity: 0 }}
                transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                className="font-semibold"
              >
                {String(safeIndex + 1).padStart(2, '0')}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="text-[#9E9E96]">/</span>
          <span>{String(count).padStart(2, '0')}</span>
        </div>
      </div>

      {/* Frameless Photo Stage — blends directly with page background over subtle adaptive aura */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 -z-10 rounded-[36px] blur-3xl transition-colors duration-700 sm:-inset-5"
          style={{ backgroundColor: auraColor }}
        />

        <div
          onMouseMove={handleStageMouseMove}
          onMouseLeave={handleStageMouseLeave}
          className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#181816]/90 shadow-[0_20px_48px_-28px_rgba(24,24,22,0.34)] sm:aspect-[16/9] sm:rounded-3xl"
        >
          {/* Desktop-only subtle cursor pill ("Geser") — zero re-render transform, disabled on touch */}
          {canShowCursorBadge && count > 1 && (
            <div
              ref={cursorBadgeRef}
              aria-hidden="true"
              className={`font-mono-label pointer-events-none absolute top-0 left-0 z-20 rounded-full border border-white/20 bg-[#181816]/75 px-2.5 py-1 text-[10px] font-medium tracking-wider text-[#F4F4F0] uppercase backdrop-blur-sm transition-opacity duration-200 will-change-transform ${
                cursorBadgeVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              Geser
            </div>
          )}
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, scale: 1.035 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
              drag={count > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.14}
              onDragEnd={(_, info) => {
                if (info.offset.x < -45 || info.velocity.x < -300) next();
                else if (info.offset.x > 45 || info.velocity.x > 300) prev();
              }}
              className={`absolute inset-0 h-full w-full touch-pan-y ${
                count > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              <img
                src={current.imageUrl}
                alt={current.title || `Foto kebersamaan ${safeIndex + 1}`}
                draggable={false}
                className="h-full w-full object-cover select-none"
              />
            </motion.div>
          </AnimatePresence>

          {/* Small translucent gallery-style Left & Right arrows right on the photo edges */}
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Slide sebelumnya"
                className="absolute top-1/2 left-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#181816]/35 text-white/95 backdrop-blur-sm transition hover:bg-[#181816]/65 active:scale-95 sm:left-4 sm:h-9 sm:w-9"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Slide berikutnya"
                className="absolute top-1/2 right-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#181816]/35 text-white/95 backdrop-blur-sm transition hover:bg-[#181816]/65 active:scale-95 sm:right-4 sm:h-9 sm:w-9"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          {/* Top-left optional location badge + top-right fullscreen trigger */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-2.5 sm:p-4">
            <AnimatePresence mode="wait">
              {current.location.trim() ? (
                <motion.span
                  key={`loc-${current.id}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                  className="font-mono-label inline-flex max-w-[74%] items-center gap-1.5 truncate rounded-full bg-[#181816]/65 px-2.5 py-1 text-[10px] font-medium tracking-wider text-[#F4F4F0] uppercase backdrop-blur-sm sm:px-3"
                >
                  <MapPin className="h-3 w-3 shrink-0 text-[#E3C068]" />
                  <span className="truncate">{current.location}</span>
                </motion.span>
              ) : (
                <span key="loc-empty" />
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="Perbesar foto"
              className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#181816]/45 text-[#F4F4F0] backdrop-blur-sm transition hover:bg-[#181816]/75 sm:h-9 sm:w-9"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Seamless Title, Caption & Dots directly on page background */}
        {(hasText || count > 1) && (
          <div className="mt-3.5 flex flex-col justify-between gap-2.5 px-0.5 sm:mt-4 sm:flex-row sm:items-end">
            <AnimatePresence mode="wait">
              {hasText ? (
                <motion.div
                  key={`meta-${current.id}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="min-w-0 max-w-2xl"
                >
                  {current.title.trim() && (
                    <h3 className="font-display text-lg font-bold tracking-tight text-[#181816] sm:text-2xl">
                      {current.title}
                    </h3>
                  )}
                  {current.caption.trim() && (
                    <p className="mt-1 text-xs leading-relaxed text-[#62625D] sm:text-sm">
                      {current.caption}
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.span
                  key={`meta-idx-${current.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="font-mono-label text-[11px] text-[#84847E]"
                >
                  Slide {String(safeIndex + 1).padStart(2, '0')} dari{' '}
                  {String(count).padStart(2, '0')}
                </motion.span>
              )}
            </AnimatePresence>

            {count > 1 && (
              <div className="flex shrink-0 items-center gap-1.5">
                {count <= 12 ? (
                  slides.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`Pilih slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        i === safeIndex
                          ? 'w-7 bg-[#181816]'
                          : 'w-1.5 bg-[#CFCFC7] hover:bg-[#8E8E87]'
                      }`}
                    />
                  ))
                ) : (
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#E0E0D8]">
                    <div
                      className="h-full rounded-full bg-[#181816] transition-all duration-300"
                      style={{ width: `${((safeIndex + 1) / count) * 100}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Responsive Horizontal Thumbnail Strip */}
      {count > 1 && (
        <div
          ref={thumbStripRef}
          className="no-scrollbar mt-4 flex snap-x gap-2 overflow-x-auto pb-1.5 sm:gap-3"
        >
          {slides.map((slide, i) => {
            const active = i === safeIndex;
            const thumbLabel = slide.title.trim() || `Foto #${String(i + 1).padStart(2, '0')}`;
            return (
              <button
                key={slide.id}
                ref={(el) => {
                  thumbRefs.current[i] = el;
                }}
                type="button"
                onClick={() => goTo(i)}
                aria-current={active ? 'true' : undefined}
                className={`group relative w-[30%] min-w-[96px] shrink-0 snap-start overflow-hidden rounded-xl border p-1 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[22%] sm:min-w-[145px] lg:w-[19%] ${
                  active
                    ? 'border-[#181816] bg-white/90 opacity-100 shadow-[0_8px_18px_-12px_rgba(24,24,22,0.42)] ring-1 ring-[#181816]'
                    : 'border-transparent bg-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#E4E4DC]">
                  <img
                    src={slide.imageUrl}
                    alt={thumbLabel}
                    className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      active ? 'scale-[1.02]' : 'group-hover:scale-105'
                    }`}
                    loading="lazy"
                  />
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 bottom-1.5 h-2 w-2 rounded-full bg-[#E3C068] ring-2 ring-[#181816]"
                    />
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1 px-1">
                  <span
                    className={`truncate text-[10px] sm:text-[11px] ${
                      active ? 'font-bold text-[#181816]' : 'font-semibold text-[#5C5C56]'
                    }`}
                  >
                    {thumbLabel}
                  </span>
                  <span
                    className={`font-mono-label shrink-0 text-[9px] sm:text-[10px] ${
                      active ? 'font-semibold text-[#181816]' : 'text-[#8A8A83]'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Fullscreen Preview */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141412]/90 p-4 backdrop-blur-sm"
          >
            <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-5xl">
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Tutup pratinjau"
                className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="relative overflow-hidden rounded-2xl bg-[#181816]">
                <img
                  src={current.imageUrl}
                  alt={current.title || `Foto ${safeIndex + 1}`}
                  className="max-h-[75vh] w-full object-contain"
                />
                {count > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prev}
                      aria-label="Slide sebelumnya"
                      className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/70"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Slide berikutnya"
                      className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/70"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
              {hasText && (
                <div className="mt-3 text-[#F4F4F0]">
                  {current.title.trim() && (
                    <div className="truncate font-display text-base font-bold sm:text-lg">
                      {current.title}
                    </div>
                  )}
                  {current.caption.trim() && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#B6B6AE]">
                      {current.caption}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
