import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Crown, Instagram, Search, X } from 'lucide-react';
import type { Category, CircleProfile, Member, RankedMember } from '../types';
import { formatInstagramHandle, getInstagramUrl } from '../utils/social';
import { MemberAvatar } from './MemberAvatar';

interface WargaViewProps {
  circle: CircleProfile;
  members: Member[];
  categories: Category[];
  memberTitles: Record<string, string[]>;
  getRankedMembers: (categoryId: string) => RankedMember[];
  onGoToLeaderboard: (categoryId?: string) => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function WargaView({
  circle,
  members,
  categories,
  memberTitles,
  getRankedMembers,
  onGoToLeaderboard,
}: WargaViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'leaders'>('all');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);

  const circleIgUrl = getInstagramUrl(circle.instagram);
  const circleIgHandle = formatInstagramHandle(circle.instagram);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filterMode === 'leaders' && (memberTitles[m.id]?.length ?? 0) === 0) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.nickname.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q) ||
        m.instagram.toLowerCase().includes(q)
      );
    });
  }, [members, search, filterMode, memberTitles]);

  return (
    <div className="flex flex-col">
      {/* Full-Bleed Deep Forest Page Header */}
      <section className="w-full border-b-2 border-[#10241A] bg-[#193326] py-10 text-[#FAF4E6] sm:py-14">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 px-4 sm:flex-row sm:items-end sm:px-8">
          <div>
            <span className="font-mono-label text-[11px] font-semibold tracking-[0.18em] text-[#C6923A] uppercase">
              Warga {circle.name} · {circle.established}
            </span>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-[#FAF4E6] sm:text-5xl">
              Wajah-wajah di {circle.name}
            </h1>
            <p className="font-editorial mt-2.5 max-w-xl text-sm leading-relaxed text-[#C7D6CD] sm:text-base">
              Kenalan sama anak-anak tongkrongan Warti. Klik username IG untuk langsung buka
              Instagram, atau klik kartu warga untuk lihat posisinya di klasemen resmi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {circleIgUrl && (
              <a
                href={circleIgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn-ochre font-mono-label inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold"
              >
                <Instagram className="h-3.5 w-3.5" />
                {circleIgHandle}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
            <div className="font-mono-label rounded-lg border-2 border-[#355F49] bg-[#214031] px-3.5 py-2 text-xs font-semibold text-[#FAF4E6]">
              {String(members.length).padStart(2, '0')} Warga
            </div>
          </div>
        </div>
      </section>

      {/* Main Warm Cream Directory Body */}
      <section className="w-full bg-[#FAF4E6] py-8 pb-16 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          {/* Search + Filter Toolbar */}
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5A7164]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, panggilan, atau @instagram..."
                className="w-full rounded-xl border-2 border-[#193326] bg-[#FFFDF7] py-2.5 pr-4 pl-10 text-sm text-[#193326] placeholder:text-[#7A8F83] focus:shadow-[3px_3px_0_#C6923A] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`rounded-lg border-2 px-4 py-2 text-xs font-bold transition ${
                  filterMode === 'all'
                    ? 'border-[#193326] bg-[#193326] text-[#FAF4E6] shadow-[3px_3px_0_#C6923A]'
                    : 'border-[#193326]/30 bg-[#FFFDF7] text-[#193326] hover:border-[#193326]'
                }`}
              >
                Semua ({members.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('leaders')}
                className={`rounded-lg border-2 px-4 py-2 text-xs font-bold transition ${
                  filterMode === 'leaders'
                    ? 'border-[#193326] bg-[#193326] text-[#FAF4E6] shadow-[3px_3px_0_#C6923A]'
                    : 'border-[#193326]/30 bg-[#FFFDF7] text-[#193326] hover:border-[#193326]'
                }`}
              >
                Pemegang #1
              </button>
            </div>
          </div>

          {/* Responsive Tactile Roster Grid */}
          {filteredMembers.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#193326] bg-[#FFFDF7] p-12 text-center text-sm text-[#4C6456]">
              Tidak ada warga yang cocok dengan pencarianmu.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {filteredMembers.map((m, idx) => {
                const globalIdx = members.findIndex((item) => item.id === m.id);
                const titles = memberTitles[m.id] ?? [];
                const igUrl = getInstagramUrl(m.instagram);
                const igHandle = formatInstagramHandle(m.instagram);

                return (
                  <motion.div
                    key={m.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMember(m)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMember(m);
                      }
                    }}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.42,
                      delay: (idx % 3) * 0.055,
                      ease: EASE_EDITORIAL,
                    }}
                    className="warga-print-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl p-3.5 text-left focus:outline-none"
                  >
                    <div className="warga-avatar-zoom relative overflow-hidden rounded-xl border border-[#193326]/20 bg-[#EAE0CA]">
                      <MemberAvatar
                        src={m.avatarUrl}
                        name={m.name}
                        tone={m.tone}
                        className="aspect-[4/4.4] w-full"
                        roundedClassName="rounded-xl"
                      />
                      <span className="font-mono-label absolute top-3 left-3 rounded-md border border-[#193326] bg-[#FAF4E6] px-2 py-0.5 text-[10px] font-bold text-[#193326]">
                        {String(globalIdx + 1).padStart(2, '0')}
                      </span>

                      {titles.length > 0 && (
                        <span className="absolute right-3 bottom-3 inline-flex max-w-[84%] items-center gap-1 truncate rounded-md border border-[#10241A] bg-[#193326] px-2.5 py-1 text-[11px] font-bold text-[#C6923A]">
                          <Crown className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            #1 {titles[0]}
                            {titles.length > 1 ? ` +${titles.length - 1}` : ''}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-[#193326]">
                            {m.nickname}
                          </h2>
                          {m.name !== m.nickname && (
                            <p className="truncate text-xs text-[#5A7164]">{m.name}</p>
                          )}
                        </div>
                        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#5A7164] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D6453A]" />
                      </div>

                      {m.role && (
                        <div className="mt-2.5">
                          <span className="font-mono-label inline-block rounded-md border border-[#193326]/20 bg-[#FAF4E6] px-2.5 py-0.5 text-[10px] font-semibold text-[#193326]">
                            {m.role}
                          </span>
                        </div>
                      )}

                      <p className="font-editorial mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#364F41]">
                        {m.bio}
                      </p>

                      {igUrl && (
                        <div className="mt-auto pt-3.5">
                          <a
                            href={igUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="warga-ig-pill font-mono-label inline-flex items-center gap-1.5 rounded-lg border-2 border-[#193326]/30 bg-[#FAF4E6] px-3 py-1.5 text-[11px] font-bold text-[#193326] transition"
                          >
                            <Instagram className="h-3.5 w-3.5 shrink-0" />
                            <span>{igHandle}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Member Detail Modal (Palette B Retro-Print) */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedMember(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#10241A]/65 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-2xl border-2 border-[#193326] bg-[#FAF4E6] p-5 shadow-[6px_6px_0_#C6923A] sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                  <MemberAvatar
                    src={selectedMember.avatarUrl}
                    name={selectedMember.name}
                    tone={selectedMember.tone}
                    className="h-16 w-16 ring-2 ring-[#193326] sm:h-20 sm:w-20"
                    roundedClassName="rounded-xl"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl font-extrabold text-[#193326] sm:text-2xl">
                      {selectedMember.name}
                    </h3>
                    {selectedMember.role && (
                      <span className="font-mono-label mt-1 inline-block rounded-md border border-[#193326]/25 bg-[#FFFDF7] px-2.5 py-0.5 text-[10px] font-semibold text-[#193326]">
                        {selectedMember.role}
                      </span>
                    )}
                    {getInstagramUrl(selectedMember.instagram) && (
                      <div className="mt-2">
                        <a
                          href={getInstagramUrl(selectedMember.instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-label inline-flex items-center gap-1.5 rounded-lg bg-[#193326] px-3 py-1 text-[11px] font-semibold text-[#FAF4E6] transition hover:bg-[#D6453A]"
                        >
                          <Instagram className="h-3 w-3 text-[#C6923A]" />
                          {formatInstagramHandle(selectedMember.instagram)}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#193326] bg-[#FFFDF7] text-[#193326] transition hover:bg-[#193326] hover:text-[#FAF4E6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedMember.bio && (
                <p className="font-editorial mt-4 rounded-xl border-2 border-[#193326]/20 bg-[#FFFDF7] p-4 text-base leading-relaxed italic text-[#193326]">
                  “{selectedMember.bio}”
                </p>
              )}

              <div className="mt-5">
                <span className="font-mono-label mb-2.5 block text-[11px] font-semibold tracking-widest text-[#5A7164] uppercase">
                  Posisi di Klasemen Resmi
                </span>
                <div className="flex flex-col gap-2">
                  {categories.map((cat) => {
                    const ranked = getRankedMembers(cat.id);
                    const entry = ranked.find((r) => r.id === selectedMember.id);
                    if (!entry) return null;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedMember(null);
                          onGoToLeaderboard(cat.id);
                        }}
                        className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#193326]/20 bg-[#FFFDF7] px-4 py-3 text-left transition hover:border-[#193326] hover:shadow-[3px_3px_0_#C6923A]"
                      >
                        <span className="truncate font-display text-sm font-bold text-[#193326]">
                          {cat.name}
                        </span>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="font-mono-label text-xs text-[#5A7164]">
                            {entry.score} pts
                          </span>
                          <span
                            className={`font-mono-label rounded-md px-2.5 py-0.5 text-xs font-bold ${
                              entry.rank === 1
                                ? 'bg-[#193326] text-[#C6923A]'
                                : entry.rank === 2
                                ? 'bg-[#DCE8E0] text-[#193326]'
                                : entry.rank === 3
                                ? 'bg-[#F4E7CF] text-[#8F5B14]'
                                : 'bg-[#EFE8D8] text-[#4C6456]'
                            }`}
                          >
                            #{entry.rank}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
