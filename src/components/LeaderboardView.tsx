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
        className={`font-mono-label inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold sm:px-2 sm:text-[11px] ${
          dark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#D9EFE2] text-[#175B38]'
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
        className={`font-mono-label inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold sm:px-2 sm:text-[11px] ${
          dark ? 'bg-rose-500/20 text-rose-300' : 'bg-[#F8DFDC] text-[#A82C23]'
        }`}
      >
        <ArrowDown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
        {Math.abs(delta)}
      </span>
    );
  }
  return (
    <span
      className={`font-mono-label inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px] ${
        dark ? 'text-[#89A595]' : 'text-[#7A8F83]'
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
    <div className="flex flex-col">
      {/* Full-Bleed Deep Forest Page Header */}
      <section className="w-full border-b-2 border-[#10241A] bg-[#193326] py-10 text-[#FAF4E6] sm:py-14">
        <div className="mx-auto flex max-w-4xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-8">
          <div>
            <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
              Klasemen Resmi {circle.name} · Dikurasi Admin
            </span>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#FAF4E6] sm:text-5xl">
              Leaderboard
            </h1>
          </div>
          {activeCategory?.updateNote && (
            <div className="font-mono-label self-start rounded-lg border-2 border-[#355F49] bg-[#214031] px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF4E6] sm:self-auto">
              {activeCategory.updateNote}
            </div>
          )}
        </div>
      </section>

      {/* Main Warm Cream Leaderboard Content */}
      <section className="w-full bg-[#FAF4E6] py-8 pb-16 sm:py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          {/* Editorial Category Filter — Wrapped cleanly WITHOUT numbers so ALL categories stay visible on mobile */}
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => {
                const isActive = cat.id === activeCategoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`relative rounded-lg border-2 px-3.5 py-1.5 text-xs font-bold transition-colors sm:px-4 sm:py-2 sm:text-sm ${
                      isActive
                        ? 'border-[#193326] text-[#FAF4E6]'
                        : 'border-[#193326]/25 bg-[#FFFDF7] text-[#193326] hover:border-[#193326]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="leaderboard-cat-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-[6px] bg-[#193326]"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Category Title Banner right above the rankings */}
          {activeCategory && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border-2 border-[#193326] bg-[#FFFDF7] px-4 py-4 shadow-[4px_4px_0_#C6923A] sm:flex-row sm:items-center sm:px-6">
              <div className="min-w-0">
                <span className="font-mono-label text-[10px] font-semibold tracking-[0.16em] text-[#D6453A] uppercase">
                  Kategori Aktif
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#193326] sm:text-3xl">
                  {activeCategory.name}
                </h2>
                {activeCategory.description && (
                  <p className="font-editorial mt-0.5 text-sm text-[#3B5245] sm:text-base">
                    {activeCategory.description}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:shrink-0 sm:self-center">
                <span className="font-mono-label rounded-lg border border-[#193326]/20 bg-[#FAF4E6] px-3 py-1.5 text-[11px] font-semibold text-[#193326]">
                  {rankedMembers.length} Warga
                </span>
                {topThree.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="tactile-btn-forest inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold"
                  >
                    <Instagram className="h-3.5 w-3.5 text-[#C6923A]" />
                    <span>Share IG Story</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Leaderboard List */}
          {rankedMembers.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#193326] bg-[#FFFDF7] p-12 text-center text-sm text-[#4C6456]">
              Belum ada warga di klasemen ini.
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              <AnimatePresence mode="popLayout">
                {rankedMembers.map((member) => {
                  const isFirst = member.rank === 1;
                  const isSecond = member.rank === 2;
                  const isThird = member.rank === 3;
                  const igUrl = getInstagramUrl(member.instagram);
                  const igHandle = formatInstagramHandle(member.instagram);

                  // #1 — Featured Deep Forest Green card with gold crown & hard offset ochre shadow
                  if (isFirst) {
                    return (
                      <motion.article
                        key={`${activeCategoryId}-${member.id}`}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28 }}
                        className="relative overflow-hidden rounded-2xl border-2 border-[#10241A] bg-[#193326] p-4 text-[#FAF4E6] shadow-[6px_6px_0_#C6923A] sm:p-7"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                          <div className="flex items-center gap-3.5 sm:contents">
                            {/* Photo frame with tasteful small gold crown */}
                            <div className="relative shrink-0 pt-2">
                              <span
                                aria-hidden="true"
                                className="absolute -top-1 left-1/2 z-10 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#10241A] bg-[#C6923A] text-[#10241A] sm:-top-1.5 sm:h-7 sm:w-7"
                              >
                                <Crown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </span>
                              <MemberAvatar
                                src={member.avatarUrl}
                                name={member.name}
                                tone={member.tone}
                                className="h-20 w-20 ring-2 ring-[#C6923A] sm:h-32 sm:w-32"
                                roundedClassName="rounded-xl"
                              />
                            </div>

                            <div className="min-w-0 flex-1 sm:hidden">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono-label inline-flex items-center gap-1 rounded-md bg-[#C6923A] px-2.5 py-0.5 text-[10px] font-bold text-[#10241A]">
                                  #01 · Peringkat Satu{categoryLabel ? ` · ${categoryLabel}` : ''}
                                </span>
                                <MovementPill delta={member.rankDelta} dark />
                              </div>
                              <h2 className="mt-1.5 truncate font-display text-2xl font-extrabold tracking-tight text-[#FAF4E6]">
                                {member.nickname}
                              </h2>
                              {igUrl && (
                                <a
                                  href={igUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono-label mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#C6923A] underline decoration-[#C6923A]/50 underline-offset-2"
                                >
                                  <Instagram className="h-3 w-3" />
                                  {igHandle}
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="hidden flex-wrap items-center gap-2 sm:flex">
                              <span className="font-mono-label rounded-md bg-[#C6923A] px-3 py-0.5 text-[11px] font-bold tracking-wide text-[#10241A] uppercase">
                                #01 · Peringkat Satu{categoryLabel ? ` · ${categoryLabel}` : ''}
                              </span>
                              <MovementPill delta={member.rankDelta} dark />
                            </div>

                            <div className="mt-2 hidden flex-wrap items-baseline gap-x-3 gap-y-1 sm:flex">
                              <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#FAF4E6]">
                                {member.nickname}
                              </h2>
                              {igUrl && (
                                <a
                                  href={igUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono-label inline-flex items-center gap-1 text-xs text-[#C6923A] underline decoration-[#C6923A]/45 underline-offset-4 transition hover:decoration-[#C6923A]"
                                >
                                  <Instagram className="h-3.5 w-3.5" />
                                  {igHandle}
                                </a>
                              )}
                            </div>

                            {member.bio && (
                              <p className="font-editorial mt-1.5 max-w-xl text-sm leading-relaxed text-[#C7D6CD] sm:mt-2 sm:text-base">
                                {member.bio}
                              </p>
                            )}
                          </div>

                          <div className="flex items-baseline justify-between border-t border-[#2E5742] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:pl-4">
                            <span className="font-mono-label text-[10px] font-semibold tracking-widest text-[#9CB8A8] uppercase">
                              Skor Resmi
                            </span>
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-display text-3xl font-extrabold tracking-tight text-[#C6923A] tabular-nums sm:text-5xl">
                                {member.score}
                              </span>
                              <span className="font-mono-label text-xs text-[#C7D6CD]">pts</span>
                            </div>
                          </div>
                        </div>
                      </motion.article>
                    );
                  }

                  const rowTheme = isSecond
                    ? {
                        card: 'border-2 border-[#193326] bg-[#E3EDE7] shadow-[4px_4px_0_#193326]',
                        badge: 'bg-[#284E3B] text-[#FAF4E6]',
                        scoreText: 'text-[#193326]',
                        subText: 'text-[#3F5D4E]',
                        photoRing: 'ring-2 ring-[#193326]/35',
                        tag: categoryLabel ? `Peringkat Dua · ${categoryLabel}` : 'Peringkat Dua',
                        tagBg: 'bg-[#FFFDF7] border-[#193326]/30 text-[#193326]',
                      }
                    : isThird
                    ? {
                        card: 'border-2 border-[#193326] bg-[#F5E8D0] shadow-[4px_4px_0_#D6453A]',
                        badge: 'bg-[#B06C25] text-[#FAF4E6]',
                        scoreText: 'text-[#193326]',
                        subText: 'text-[#6D4A22]',
                        photoRing: 'ring-2 ring-[#C6923A]',
                        tag: categoryLabel ? `Peringkat Tiga · ${categoryLabel}` : 'Peringkat Tiga',
                        tagBg: 'bg-[#FFFDF7] border-[#C6923A] text-[#7A4B16]',
                      }
                    : {
                        card: 'border-2 border-[#193326]/20 bg-[#FFFDF7]',
                        badge: 'bg-[#EFE8D8] text-[#3B5245]',
                        scoreText: 'text-[#193326]',
                        subText: 'text-[#5A7164]',
                        photoRing: 'ring-1 ring-[#193326]/20',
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
                      className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors sm:gap-5 sm:px-5 sm:py-4 ${rowTheme.card}`}
                    >
                      <div className="flex w-9 shrink-0 flex-col items-center gap-1 sm:w-12">
                        <span
                          className={`font-mono-label flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums sm:h-9 sm:w-9 sm:text-sm ${rowTheme.badge}`}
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
                              className={`font-mono-label inline-block max-w-full truncate rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${rowTheme.tagBg}`}
                            >
                              {rowTheme.tag}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <h3 className="truncate font-display text-base font-extrabold tracking-tight text-[#193326] sm:text-xl">
                            {member.nickname}
                          </h3>
                          {igUrl && (
                            <a
                              href={igUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`font-mono-label inline-flex items-center gap-1 text-[11px] underline decoration-current/35 underline-offset-2 transition hover:text-[#D6453A] ${rowTheme.subText}`}
                            >
                              <Instagram className="h-3 w-3 shrink-0" />
                              {igHandle}
                            </a>
                          )}
                        </div>
                        <p className={`font-editorial mt-0.5 truncate text-xs sm:text-sm ${rowTheme.subText}`}>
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
            <section className="mt-12 border-t-2 border-[#193326]/20 pt-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#D6453A]" />
                  <h2 className="font-display text-lg font-extrabold text-[#193326] sm:text-xl">
                    Arsip Periode Sebelumnya
                  </h2>
                </div>
                {catArchivesCount > 0 && catArchivesCount < archives.length && (
                  <button
                    type="button"
                    onClick={() => setShowAllArchives((v) => !v)}
                    className="nav-dotted-link font-mono-label text-[11px] font-semibold text-[#193326]"
                  >
                    {showAllArchives ? 'Filter kategori ini' : `Lihat semua arsip (${archives.length})`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {visibleArchives.map((edition) => (
                  <div
                    key={edition.id}
                    className="rounded-2xl border-2 border-[#193326]/25 bg-[#FFFDF7] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-[#193326]">
                        {edition.categoryName}
                      </span>
                      <span className="font-mono-label rounded-md border border-[#193326]/20 bg-[#FAF4E6] px-2 py-0.5 text-[10px] font-semibold text-[#3B5245]">
                        {edition.label}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-col gap-2">
                      {edition.topEntries.map((entry) => (
                        <div
                          key={`${edition.id}-${entry.memberId}`}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF4E6] px-3 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-mono-label flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                                entry.rank === 1
                                  ? 'bg-[#193326] text-[#C6923A]'
                                  : entry.rank === 2
                                  ? 'bg-[#284E3B] text-[#FAF4E6]'
                                  : 'bg-[#B06C25] text-[#FAF4E6]'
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
                            <span className="truncate font-display text-xs font-bold text-[#193326]">
                              {entry.nickname}
                            </span>
                          </div>
                          <span className="font-mono-label shrink-0 text-[11px] font-semibold text-[#4C6456]">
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

          <p className="font-editorial mt-9 text-center text-xs text-[#5A7164] sm:text-sm">
            Peringkat dan skor resmi diperbarui berkala oleh admin berdasarkan hasil vote Instagram
            &amp; data {circle.name}.
          </p>
        </div>
      </section>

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
