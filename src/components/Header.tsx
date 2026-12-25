import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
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
    const onScroll = () => {
      setScrolled(window.scrollY > 14);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Minimal editorial sticky bar with subtle floating glass transition on scroll */}
      <header className="sticky top-0 z-40 px-0 transition-all duration-300 sm:px-4 sm:pt-2.5">
        <div
          className={`mx-auto flex h-15 max-w-6xl items-center justify-between gap-2 px-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-16 sm:rounded-full sm:px-6 ${
            scrolled
              ? 'border-b border-[#DEDED6] bg-[#F4F4F0]/82 shadow-[0_10px_30px_-20px_rgba(24,24,22,0.28)] backdrop-blur-lg sm:border'
              : 'border-b border-[#E4E4DE]/90 bg-[#F4F4F0]/78 backdrop-blur-md sm:border sm:border-transparent sm:bg-transparent sm:backdrop-blur-none'
          }`}
        >
          {/* Left: Heritage Crest Logo + Compact Circle Name only */}
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className="group flex shrink-0 items-center gap-2 text-left focus:outline-none sm:gap-2.5"
          >
            {logoUrl && (
              <img
                src={logoUrl}
                alt={`Logo ${circleName}`}
                className="h-9 w-9 shrink-0 object-contain transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 sm:h-10 sm:w-10"
              />
            )}
            <span className="font-display text-sm font-bold tracking-tight text-[#181816] sm:text-[15px]">
              {circleName}
            </span>
          </button>

          {/* Desktop & Tablet Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'text-[#F4F4F0]'
                      : 'text-[#5C5C58] hover:text-[#181816]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-active"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#181816]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right mono counter */}
          <div className="font-mono-label shrink-0 text-[11px] font-medium tracking-wider text-[#6D6D68] uppercase">
            {String(memberCount).padStart(2, '0')} Warga
          </div>
        </div>
      </header>

      {/* Signature Awwwards-style floating dark bottom dock (mobile) */}
      <div className="pointer-events-none fixed right-0 bottom-4 left-0 z-40 flex justify-center px-4 md:hidden">
        <nav className="dock-shadow pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-[#181816]/95 p-1.5 backdrop-blur-md">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  isActive ? 'text-[#181816]' : 'text-[#A8A8A2] hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#F4F4F0]"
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
