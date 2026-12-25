import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { PublicView } from '../types';

interface HeaderProps {
  circleName: string;
  logoUrl: string;
  activeView: PublicView;
  onChangeView: (view: PublicView) => void;
  memberCount: number;
}

const NAV_ITEMS: { id: PublicView; label: string }[] = [
  { id: 'home', label: 'Beranda' },
  { id: 'warga', label: 'Warga' },
  { id: 'leaderboard', label: 'Klasemen' },
];

export function Header({
  circleName,
  logoUrl,
  activeView,
  onChangeView,
  memberCount,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Sticky Editorial Retro-Print Top Navbar */}
      <header
        className={`sticky top-0 z-40 border-b-2 border-[#193326] transition-colors duration-200 ${
          scrolled
            ? 'bg-[#FAF4E6]/96 shadow-[0_4px_0_rgba(25,51,38,0.12)]'
            : 'bg-[#FAF4E6]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-8">
          {/* Left: Heritage Crest Logo + Bold Geometric Brand Name */}
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          >
            {logoUrl && (
              <img
                src={logoUrl}
                alt={`Logo ${circleName}`}
                className="h-9 w-9 shrink-0 object-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-3 sm:h-11 sm:w-11"
              />
            )}
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-extrabold tracking-[-0.03em] text-[#193326] sm:text-lg">
                {circleName}
              </span>
              <span className="font-mono-label mt-0.5 text-[9px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
                EST. 2022
              </span>
            </div>
          </button>

          {/* Center: Dotted-Underline Editorial Links (Desktop & Tablet) */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  data-active={isActive ? 'true' : 'false'}
                  className="nav-dotted-link text-sm font-bold tracking-tight text-[#193326] focus:outline-none"
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Tactile CTA on Desktop, Member Counter Pill on Mobile */}
          <div className="flex shrink-0 items-center gap-3">
            <span className="font-mono-label rounded-md border border-[#193326]/25 bg-[#FFFDF7] px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#193326] uppercase md:hidden">
              {String(memberCount).padStart(2, '0')} Warga
            </span>

            <button
              type="button"
              onClick={() =>
                onChangeView(activeView === 'leaderboard' ? 'warga' : 'leaderboard')
              }
              className="tactile-btn-forest hidden items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold tracking-wide uppercase md:inline-flex"
            >
              <span>{activeView === 'leaderboard' ? 'Lihat Warga' : 'Klasemen Resmi'}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C6923A]" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tactile Retro-Print Bottom Dock */}
      <div className="pointer-events-none fixed right-0 bottom-4 left-0 z-40 flex justify-center px-4 md:hidden">
        <nav
          aria-label="Navigasi mobile"
          className="dock-shadow pointer-events-auto flex items-center gap-1 rounded-xl border-2 border-[#10241A] bg-[#193326] p-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative rounded-lg px-4 py-2 text-xs font-bold tracking-wide transition-colors ${
                  isActive ? 'text-[#193326]' : 'text-[#D7E3DC] hover:text-[#FAF4E6]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#FAF4E6]"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
