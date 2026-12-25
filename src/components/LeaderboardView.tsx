import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDown, ArrowUp, Crown, History, Instagram, Minus } from 'lucide-react';
import type { ArchiveEdition, Category, CircleProfile, RankedMember } from '../types';
import { formatInstagramHandle, getInstagramUrl } from '../utils/social';
import { MemberAvatar } from './MemberAvatar';
import { StoryShareModal } from './StoryShareModal';

interface LeaderboardViewProps {
  circle: CircleProfile;
  categories: Category[];
  activeCategoryId: string;
  activeCategory: Category | null;
  rankedMembers: RankedMember[];
  archives: ArchiveEdition[];
  onSelectCategory: (id: string) => void;
}

function MovementPill({ delta, dark = false }: { delta: number; dark?: boolean }) {
  if (delta > 0) {
    return (
      <span
        className={`font-mono-label inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium sm:px-2 sm:text-[11px] ${
          dark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#E3F1E8] text-[#1F6B43]'
        }`}
      >
        <ArrowUp className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
        {delta}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span
        className={`font-mono-label inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium sm:px-2 sm:text-[11px] ${
          dark ? 'bg-rose-500/20 text-rose-300' : 'bg-[#F6E4E2] text-[#A23B32]'
        }`}
      >
        <ArrowDown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
        {Math.abs(delta)}
      </span>
    );
  }
  return (
    <span
      className={`font-mono-label inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px] ${
        dark ? 'text-[#8B8B84]' : 'text-[#9B9B94]'
      }`}
    >
      <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
    </span>
  );
}

export function LeaderboardView({
  circle,
  categories,
  activeCategoryId,
  activeCategory,
  rankedMembers,
  archives,
  onSelectCategory,
}: LeaderboardViewProps) {
  const [showAllArchives, setShowAllArchives] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const topThree = useMemo(() => rankedMembers.slice(0, 3), [rankedMembers]);

  const catArchivesCount = useMemo(
    () => archives.filter((a) => a.categoryId === activeCategoryId).length,
    [archives, activeCategoryId]
  );

  const visibleArchives = useMemo(() => {
    if (showAllArchives) return archives;
    const forCat = archives.filter((a) => a.categoryId === activeCategoryId);
    return forCat.length > 0 ? forCat : archives;
  }, [archives, activeCategoryId, showAllArchives]);

  const categoryLabel = activeCategory?.name ?? '';

  return (
    <div className="mx-auto max-w-4xl pb-12">
      {/* Page Header */}
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#E4E4DE] pb-5 sm:mb-7 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
            Klasemen Resmi · Dikurasi Admin
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#181816] sm:text-5xl">
            Leaderboard
          </h1>
        </div>
        {activeCategory?.updateNote && (
          <div className="font-mono-label self-start rounded-full border border-[#DFDFD8] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#52524E] sm:self-auto">
            {activeCategory.updateNote}
          </div>
        )}
      </div>

      {/* Editorial Category Filter — Wrapped so ALL categories stay immediately visible on mobile & desktop */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#7E7E78] uppercase">
            Pilih Kategori ({categories.length})
          </span>
          <span className="font-mono-label text-[10px] text-[#94948D] sm:hidden">
            Ketuk untuk ganti
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat, idx) => {
            const isActive = cat.id === activeCategoryId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`relative rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-4 sm:py-2 sm:text-sm ${
                  isActive
                    ? 'border-[#181816] text-[#F4F4F0]'
                    : 'border-[#DFDFD8] bg-white text-[#52524D] hover:border-[#B6B6AE] hover:text-[#181816]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="leaderboard-cat-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#181816]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className={`font-mono-label text-[10px] ${
                      isActive ? 'text-[#E3C068]' : 'text-[#9A9A93]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{cat.name}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Category Title Banner right above the rankings */}
      {activeCategory && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E4DE] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:px-5 sm:py-4">
          <div className="min-w-0">
            <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#84847E] uppercase">
              Kategori Aktif
            </span>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-[#181816] sm:text-2xl">
              {activeCategory.name}
            </h2>
            {activeCategory.description && (
              <p className="mt-0.5 text-xs text-[#666660] sm:text-sm">
                {activeCategory.description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:shrink-0 sm:self-center">
            <span className="font-mono-label rounded-full bg-[#F4F4F0] px-3 py-1.5 text-[11px] font-medium text-[#5C5C57]">
              {rankedMembers.length} Warga
            </span>
            {topThree.length > 0 && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#181816] px-3.5 py-1.5 text-xs font-semibold text-[#F6F6F2] transition hover:bg-[#2E2E29] active:scale-[0.98]"
              >
                <Instagram className="h-3.5 w-3.5 text-[#E3C068]" />
                <span>Share IG Story</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Leaderboard List */}
      {rankedMembers.length === 0 ? (
        <div className="rounded-3xl border border-[#E4E4DE] bg-white p-12 text-center text-sm text-[#6E6E68]">
          Belum ada warga di klasemen ini.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <AnimatePresence mode="popLayout">
            {rankedMembers.map((member) => {
              const isFirst = member.rank === 1;
              const isSecond = member.rank === 2;
              const isThird = member.rank === 3;
              const igUrl = getInstagramUrl(member.instagram);
              const igHandle = formatInstagramHandle(member.instagram);

              // #1 — Featured bigger card with small crown on photo frame
              if (isFirst) {
                return (
                  <motion.article
                    key={`${activeCategoryId}-${member.id}`}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="relative overflow-hidden rounded-3xl border border-[#2C2C28] bg-[#181816] p-4 text-[#F6F6F2] shadow-[0_18px_40px_-22px_rgba(24,24,22,0.55)] sm:p-7"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                      <div className="flex items-center gap-3.5 sm:contents">
                        {/* Photo frame with tasteful small gold crown */}
                        <div className="relative shrink-0 pt-2">
                          <span
                            aria-hidden="true"
                            className="absolute -top-1 left-1/2 z-10 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border border-[#181816] bg-[#E3C068] text-[#181816] shadow-sm sm:-top-1.5 sm:h-7 sm:w-7"
                          >
                            <Crown className="h-3.5 w-3.5 fill-[#181816]/15 sm:h-4 sm:w-4" />
                          </span>
                          <MemberAvatar
                            src={member.avatarUrl}
                            name={member.name}
                            tone={member.tone}
                            className="h-20 w-20 ring-2 ring-[#E3C068]/80 sm:h-32 sm:w-32"
                            roundedClassName="rounded-2xl"
                          />
                        </div>

                        <div className="min-w-0 flex-1 sm:hidden">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-label inline-flex items-center gap-1 rounded-full bg-[#E3C068] px-2.5 py-0.5 text-[10px] font-semibold text-[#181816]">
                              #01 · Peringkat Satu{categoryLabel ? ` · ${categoryLabel}` : ''}
                            </span>
                            <MovementPill delta={member.rankDelta} dark />
                          </div>
                          <h2 className="mt-1.5 truncate font-display text-2xl font-extrabold tracking-tight text-white">
                            {member.nickname}
                          </h2>
                          {igUrl && (
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono-label mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#E3C068] underline decoration-[#E3C068]/40 underline-offset-2"
                            >
                              <Instagram className="h-3 w-3" />
                              {igHandle}
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="hidden flex-wrap items-center gap-2 sm:flex">
                          <span className="font-mono-label rounded-full bg-[#E3C068] px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#181816] uppercase">
                            #01 · Peringkat Satu{categoryLabel ? ` · ${categoryLabel}` : ''}
                          </span>
                          <MovementPill delta={member.rankDelta} dark />
                        </div>

                        <div className="mt-2 hidden flex-wrap items-baseline gap-x-3 gap-y-1 sm:flex">
                          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">
                            {member.nickname}
                          </h2>
                          {igUrl && (
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono-label inline-flex items-center gap-1 text-xs text-[#E3C068] underline decoration-[#E3C068]/35 underline-offset-4 transition hover:decoration-[#E3C068]"
                            >
                              <Instagram className="h-3.5 w-3.5" />
                              {igHandle}
                            </a>
                          )}
                        </div>

                        {member.bio && (
                          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#C2C2BA] sm:mt-2 sm:text-sm">
                            {member.bio}
                          </p>
                        )}
                      </div>

                      <div className="flex items-baseline justify-between border-t border-white/10 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:pl-4">
                        <span className="font-mono-label text-[10px] tracking-widest text-[#94948C] uppercase">
                          Skor Resmi
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-3xl font-extrabold tracking-tight text-[#E3C068] tabular-nums sm:text-5xl">
                            {member.score}
                          </span>
                          <span className="font-mono-label text-xs text-[#A5A59D]">pts</span>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              }

              const rowTheme = isSecond
                ? {
                    card: 'border-[#CFD7E2] bg-[#ECEFF4]',
                    badge: 'bg-[#475569] text-white',
                    scoreText: 'text-[#1E293B]',
                    subText: 'text-[#5A6678]',
                    photoRing: 'ring-1 ring-[#B8C4D4]',
                    tag: categoryLabel ? `Peringkat Dua · ${categoryLabel}` : 'Peringkat Dua',
                    tagBg: 'bg-white/75 border-[#C5D0DF] text-[#334155]',
                  }
                : isThird
                ? {
                    card: 'border-[#E1C8B4] bg-[#F5ECE4]',
                    badge: 'bg-[#8F5938] text-white',
                    scoreText: 'text-[#3D2516]',
                    subText: 'text-[#7A5D4B]',
                    photoRing: 'ring-1 ring-[#D4B399]',
                    tag: categoryLabel ? `Peringkat Tiga · ${categoryLabel}` : 'Peringkat Tiga',
                    tagBg: 'bg-white/75 border-[#DCC1AA] text-[#7A4B2E]',
                  }
                : {
                    card: 'border-[#E5E5DF] bg-white',
                    badge: 'bg-[#F0F0EB] text-[#5C5C56]',
                    scoreText: 'text-[#181816]',
                    subText: 'text-[#70706A]',
                    photoRing: 'ring-1 ring-[#E4E4DE]',
                    tag: null,
                    tagBg: '',
                  };

              return (
                <motion.article
                  key={`${activeCategoryId}-${member.id}`}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition-colors sm:gap-5 sm:px-5 sm:py-4 ${rowTheme.card}`}
                >
                  <div className="flex w-9 shrink-0 flex-col items-center gap-1 sm:w-12">
                    <span
                      className={`font-mono-label flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums sm:h-9 sm:w-9 sm:text-sm ${rowTheme.badge}`}
                    >
                      {String(member.rank).padStart(2, '0')}
                    </span>
                    <MovementPill delta={member.rankDelta} />
                  </div>

                  <MemberAvatar
                    src={member.avatarUrl}
                    name={member.name}
                    tone={member.tone}
                    className={`h-12 w-12 sm:h-16 sm:w-16 ${rowTheme.photoRing}`}
                    roundedClassName="rounded-xl"
                  />

                  <div className="min-w-0 flex-1">
                    {rowTheme.tag && (
                      <div className="mb-1">
                        <span
                          className={`font-mono-label inline-block max-w-full truncate rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${rowTheme.tagBg}`}
                        >
                          {rowTheme.tag}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h3 className="truncate font-display text-base font-bold tracking-tight text-[#181816] sm:text-xl">
                        {member.nickname}
                      </h3>
                      {igUrl && (
                        <a
                          href={igUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`font-mono-label inline-flex items-center gap-1 text-[11px] underline decoration-current/30 underline-offset-2 transition hover:text-[#181816] ${rowTheme.subText}`}
                        >
                          <Instagram className="h-3 w-3 shrink-0" />
                          {igHandle}
                        </a>
                      )}
                    </div>
                    <p className={`mt-0.5 truncate text-xs sm:text-sm ${rowTheme.subText}`}>
                      {member.bio}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end pl-1 sm:pl-2">
                    <span
                      className={`font-display text-xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${rowTheme.scoreText}`}
                    >
                      {member.score}
                    </span>
                    <span className={`font-mono-label text-[9px] uppercase sm:text-[10px] ${rowTheme.subText}`}>
                      pts
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Riwayat / Arsip Periode Klasemen */}
      {archives.length > 0 && (
        <section className="mt-12 border-t border-[#E4E4DE] pt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#6E6E68]" />
              <h2 className="font-display text-lg font-bold text-[#181816] sm:text-xl">
                Arsip Periode Sebelumnya
              </h2>
            </div>
            {catArchivesCount > 0 && catArchivesCount < archives.length && (
              <button
                type="button"
                onClick={() => setShowAllArchives((v) => !v)}
                className="font-mono-label text-[11px] text-[#52524D] underline decoration-[#C8C8C0] underline-offset-4 hover:text-[#181816]"
              >
                {showAllArchives ? 'Filter kategori ini' : `Lihat semua arsip (${archives.length})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {visibleArchives.map((edition) => (
              <div
                key={edition.id}
                className="rounded-2xl border border-[#E4E4DE] bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#181816]">
                    {edition.categoryName}
                  </span>
                  <span className="font-mono-label rounded-full bg-[#F4F4F0] px-2.5 py-0.5 text-[10px] text-[#666660]">
                    {edition.label}
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-2">
                  {edition.topEntries.map((entry) => (
                    <div
                      key={`${edition.id}-${entry.memberId}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF9F6] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`font-mono-label flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                            entry.rank === 1
                              ? 'bg-[#181816] text-[#E3C068]'
                              : entry.rank === 2
                              ? 'bg-[#475569] text-white'
                              : 'bg-[#8F5938] text-white'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <MemberAvatar
                          src={entry.avatarUrl}
                          name={entry.name}
                          className="h-7 w-7"
                          roundedClassName="rounded-lg"
                        />
                        <span className="truncate text-xs font-semibold text-[#181816]">
                          {entry.nickname}
                        </span>
                      </div>
                      <span className="font-mono-label shrink-0 text-[11px] font-medium text-[#666660]">
                        {entry.score} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-center text-xs text-[#85857E]">
        Peringkat dan skor resmi diperbarui berkala oleh admin berdasarkan hasil vote Instagram &amp; data circle.
      </p>

      {activeCategory && (
        <StoryShareModal
          isOpen={shareOpen}
          onClose={() => setShareOpen(false)}
          category={activeCategory}
          topThree={topThree}
          circle={circle}
        />
      )}
    </div>
  );
}
