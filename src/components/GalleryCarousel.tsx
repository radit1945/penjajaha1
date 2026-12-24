import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MapPin,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { GallerySlide } from '../types';

interface GalleryCarouselProps {
  slides: GallerySlide[];
}

export function GalleryCarousel({ slides }: GalleryCarouselProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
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

  // Keep active thumbnail visible inside horizontal strip without scrolling the whole page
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
    if (!isAutoPlay || isHovering || lightboxOpen || count <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((i) => (i + 1) % count);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isAutoPlay, isHovering, lightboxOpen, count]);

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
    <section
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#E4E4DE] pb-4 sm:mb-7 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
            01 / Foto Kebersamaan
          </span>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#181816] sm:text-4xl">
            Arsip Momen & Tongkrongan
          </h2>
        </div>

        {/* Slide Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="font-mono-label mr-1 text-xs font-medium text-[#6B6B65] tabular-nums">
            {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIsAutoPlay((v) => !v)}
                title={isAutoPlay ? 'Jeda auto-slide' : 'Jalankan auto-slide'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFDFD8] bg-white text-[#52524D] transition hover:border-[#181816] hover:text-[#181816]"
              >
                {isAutoPlay ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={prev}
                aria-label="Slide sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFDFD8] bg-white text-[#181816] transition hover:border-[#181816] active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Slide berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#181816] text-[#F4F4F0] transition hover:bg-[#2E2E2B] active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Interactive Slide Frame */}
      <div className="overflow-hidden rounded-3xl border border-[#E4E4DE] bg-white p-2.5 sm:p-4">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#EAEAE4] sm:aspect-[16/9]">
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 32 : -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -32 : 32 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              drag={count > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) next();
                else if (info.offset.x > 50) prev();
              }}
              className={`relative h-full w-full ${
                count > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              <img
                src={current.imageUrl}
                alt={current.title || `Foto kebersamaan ${safeIndex + 1}`}
                draggable={false}
                className="h-full w-full object-cover select-none"
              />

              {/* Top-left optional location badge + top-right fullscreen trigger */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-2.5 sm:p-4">
                {current.location.trim() ? (
                  <span className="font-mono-label inline-flex max-w-[74%] items-center gap-1.5 truncate rounded-full bg-[#181816]/80 px-2.5 py-1 text-[10px] font-medium tracking-wider text-[#F4F4F0] uppercase backdrop-blur-sm sm:px-3">
                    <MapPin className="h-3 w-3 shrink-0 text-[#E3C068]" />
                    <span className="truncate">{current.location}</span>
                  </span>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  title="Perbesar foto"
                  className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#181816]/75 text-[#F4F4F0] backdrop-blur-sm transition hover:bg-[#181816] sm:h-9 sm:w-9"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Optional Title & Caption Row (cleanly adapts when caption/title is empty) */}
        {(hasText || count > 1) && (
          <div
            className={`flex flex-col justify-between gap-3 px-1.5 sm:flex-row sm:items-end ${
              hasText ? 'mt-4 pb-1' : 'mt-3 pb-0.5'
            }`}
          >
            {hasText ? (
              <div className="min-w-0 max-w-2xl">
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
              </div>
            ) : (
              <span className="font-mono-label text-[11px] text-[#84847E]">
                Slide {String(safeIndex + 1).padStart(2, '0')} dari {String(count).padStart(2, '0')}
              </span>
            )}

            {/* Progress Indicator (dots for <=12 slides, compact bar for >12 slides) */}
            {count > 1 && (
              <div className="flex shrink-0 items-center gap-1.5">
                {count <= 12 ? (
                  slides.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`Pilih slide ${i + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        i === safeIndex
                          ? 'w-7 bg-[#181816]'
                          : 'w-2 bg-[#D6D6CE] hover:bg-[#9E9E96]'
                      }`}
                    />
                  ))
                ) : (
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#E4E4DE]">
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

      {/* Responsive Horizontal Thumbnail Strip — scales smoothly for 5, 10, 20+ slides */}
      {count > 1 && (
        <div
          ref={thumbStripRef}
          className="no-scrollbar mt-3 flex snap-x gap-2 overflow-x-auto pb-1 sm:gap-3"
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
                className={`group relative w-[28%] min-w-[92px] shrink-0 snap-start overflow-hidden rounded-xl border p-1 text-left transition sm:w-[22%] sm:min-w-[145px] lg:w-[19%] ${
                  active
                    ? 'border-[#181816] bg-white shadow-xs'
                    : 'border-[#E4E4DE] bg-white/60 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#EAEAE4]">
                  <img
                    src={slide.imageUrl}
                    alt={thumbLabel}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1 px-1">
                  <span className="truncate text-[10px] font-semibold text-[#181816] sm:text-[11px]">
                    {thumbLabel}
                  </span>
                  <span className="font-mono-label shrink-0 text-[9px] text-[#7A7A73] sm:text-[10px]">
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
              <div className="overflow-hidden rounded-2xl bg-[#181816]">
                <img
                  src={current.imageUrl}
                  alt={current.title || `Foto ${safeIndex + 1}`}
                  className="max-h-[75vh] w-full object-contain"
                />
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 text-[#F4F4F0]">
                <div className="min-w-0">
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
                {count > 1 && (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={prev}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white hover:bg-white/10"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
