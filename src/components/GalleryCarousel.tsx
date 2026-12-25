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

export function GalleryCarousel({ slides }: GalleryCarouselProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHovering, setIsHovering] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const thumbStripRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  // Smoothly center active thumbnail inside horizontal strip without scrolling the page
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

  // Gentle auto-advance (pauses while hovering or viewing lightbox)
  useEffect(() => {
    if (isHovering || lightboxOpen || count <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((i) => (i + 1) % count);
    }, 6500);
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.52, ease: EASE_EDITORIAL }}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Editorial Section Header + Oversized Counter */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#193326] pb-4 sm:mb-8">
        <div>
          <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#D6453A] uppercase">
            01 / Foto Kebersamaan
          </span>
          <h2 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#193326] sm:text-5xl">
            Arsip Momen &amp; Tongkrongan
          </h2>
        </div>

        {/* Big Print Counter + Tactile Prev/Next */}
        <div className="flex items-center gap-3">
          <div className="font-display inline-flex items-baseline gap-1 text-2xl font-extrabold tracking-tight text-[#193326] tabular-nums sm:text-3xl">
            <span className="relative inline-flex h-8 w-9 items-center justify-end overflow-hidden text-[#193326] sm:h-9 sm:w-11">
              <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                <motion.span
                  key={safeIndex}
                  custom={direction}
                  initial={{ y: direction > 0 ? 18 : -18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: direction > 0 ? -18 : 18, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                >
                  {String(safeIndex + 1).padStart(2, '0')}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="text-base font-bold text-[#C6923A] sm:text-lg">/</span>
            <span className="text-base font-bold text-[#5A7164] sm:text-lg">
              {String(count).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>

      {/* Main Seamless Drag & Swipe Photo Stage (No white outer frame, crisp print border + offset) */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border-2 border-[#193326] bg-[#10241A] shadow-[6px_6px_0_#C6923A] sm:aspect-[16/9]">
        <AnimatePresence initial={false} mode="sync" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 34 : -34, scale: 1.02 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: direction > 0 ? -24 : 24, scale: 0.99 }}
            transition={{ duration: 0.48, ease: EASE_EDITORIAL }}
            drag={count > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.16}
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

        {/* Small Translucent Gallery-Style Left & Right Navigation Arrows on Photo Sides */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Slide sebelumnya"
              className="absolute top-1/2 left-2.5 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF4E6]/30 bg-[#193326]/55 text-[#FAF4E6] backdrop-blur-xs transition hover:bg-[#193326]/85 active:scale-95 sm:left-4 sm:h-10 sm:w-10"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Slide berikutnya"
              className="absolute top-1/2 right-2.5 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF4E6]/30 bg-[#193326]/55 text-[#FAF4E6] backdrop-blur-xs transition hover:bg-[#193326]/85 active:scale-95 sm:right-4 sm:h-10 sm:w-10"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}

        {/* Top-left location stamp & top-right lightbox button */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-3 sm:p-4">
          <AnimatePresence mode="wait">
            {current.location.trim() ? (
              <motion.span
                key={`loc-${current.id}`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                className="font-mono-label inline-flex max-w-[75%] items-center gap-1.5 truncate rounded-md border border-[#FAF4E6]/25 bg-[#193326]/80 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#FAF4E6] uppercase"
              >
                <MapPin className="h-3 w-3 shrink-0 text-[#C6923A]" />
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
            className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#FAF4E6]/25 bg-[#193326]/70 text-[#FAF4E6] transition hover:bg-[#193326] sm:h-9 sm:w-9"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Staggered Editorial Title & Serif Caption Row + Progress Dots */}
      {(hasText || count > 1) && (
        <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <AnimatePresence mode="wait">
            {hasText ? (
              <motion.div
                key={`meta-${current.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
                className="min-w-0 max-w-2xl"
              >
                {current.title.trim() && (
                  <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-[#193326] sm:text-2xl">
                    {current.title}
                  </h3>
                )}
                {current.caption.trim() && (
                  <p className="font-editorial mt-1 text-sm leading-relaxed text-[#3B5245] sm:text-base">
                    {current.caption}
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.span
                key={`meta-empty-${current.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="font-mono-label text-xs text-[#5A7164]"
              >
                Arsip #{String(safeIndex + 1).padStart(2, '0')} dari {String(count).padStart(2, '0')}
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
                    className={`h-2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      i === safeIndex
                        ? 'w-8 bg-[#193326]'
                        : 'w-2 bg-[#193326]/25 hover:bg-[#193326]/55'
                    }`}
                  />
                ))
              ) : (
                <div className="h-2 w-28 overflow-hidden rounded-full bg-[#193326]/20">
                  <div
                    className="h-full rounded-full bg-[#193326] transition-all duration-300"
                    style={{ width: `${((safeIndex + 1) / count) * 100}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Horizontal Photo Strip — Auto-scrolls smoothly to active slide */}
      {count > 1 && (
        <div
          ref={thumbStripRef}
          className="no-scrollbar mt-5 flex snap-x gap-2.5 overflow-x-auto pb-2 sm:gap-3.5"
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
                className={`group relative w-[33%] min-w-[104px] shrink-0 snap-start overflow-hidden rounded-xl border-2 p-1.5 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[22%] sm:min-w-[152px] lg:w-[19%] ${
                  active
                    ? 'border-[#193326] bg-[#FFFDF7] opacity-100 shadow-[3px_3px_0_#C6923A]'
                    : 'border-[#193326]/20 bg-[#FAF4E6] opacity-65 hover:border-[#193326]/60 hover:opacity-100'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#E3D8C2]">
                  <img
                    src={slide.imageUrl}
                    alt={thumbLabel}
                    className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      active ? 'scale-[1.03]' : 'group-hover:scale-105'
                    }`}
                    loading="lazy"
                  />
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 bottom-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#193326] bg-[#D6453A]"
                    />
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                  <span
                    className={`truncate text-[10px] sm:text-[11px] ${
                      active ? 'font-extrabold text-[#193326]' : 'font-semibold text-[#476053]'
                    }`}
                  >
                    {thumbLabel}
                  </span>
                  <span
                    className={`font-mono-label shrink-0 text-[9px] sm:text-[10px] ${
                      active ? 'font-bold text-[#D6453A]' : 'text-[#6A8073]'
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#10241A]/92 p-4 backdrop-blur-xs"
          >
            <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-5xl">
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Tutup pratinjau"
                className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-lg border border-[#FAF4E6]/30 bg-[#193326] text-[#FAF4E6] transition hover:bg-[#C6923A] hover:text-[#10241A]"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#C6923A] bg-[#10241A]">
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
                      className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF4E6]/30 bg-[#193326]/70 text-[#FAF4E6] transition hover:bg-[#193326]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Slide berikutnya"
                      className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#FAF4E6]/30 bg-[#193326]/70 text-[#FAF4E6] transition hover:bg-[#193326]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
              {hasText && (
                <div className="mt-3 text-[#FAF4E6]">
                  {current.title.trim() && (
                    <div className="truncate font-display text-base font-extrabold sm:text-lg">
                      {current.title}
                    </div>
                  )}
                  {current.caption.trim() && (
                    <p className="font-editorial mt-0.5 line-clamp-2 text-sm text-[#C7D6CD]">
                      {current.caption}
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
