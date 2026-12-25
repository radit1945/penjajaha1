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
    <div className="pb-12">
      {/* Page Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#E4E4DE] pb-5 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono-label text-[11px] font-medium tracking-widest text-[#6E6E68] uppercase">
            Warga Circle · {circle.established}
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#181816] sm:text-5xl">
            Wajah-wajah di {circle.name}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#62625D]">
            Kenalan sama anak-anak tongkrongan WARTI. Klik username IG untuk langsung
            buka Instagram, atau klik kartu warga untuk lihat posisinya di klasemen resmi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {circleIgUrl && (
            <a
              href={circleIgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-label inline-flex items-center gap-1.5 rounded-full bg-[#181816] px-3.5 py-1.5 text-[11px] font-medium text-[#F4F4F0] transition hover:bg-[#2E2E2B]"
            >
              <Instagram className="h-3.5 w-3.5" />
              {circleIgHandle}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
          <div className="font-mono-label rounded-full border border-[#DFDFD8] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#52524E]">
            {String(members.length).padStart(2, '0')} Warga
          </div>
        </div>
      </div>

      {/* Search + Filter Toolbar */}
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#84847E]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, panggilan, atau @instagram..."
            className="w-full rounded-full border border-[#DFDFD8] bg-white py-2.5 pr-4 pl-10 text-sm text-[#181816] placeholder:text-[#96968F] focus:border-[#181816] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              filterMode === 'all'
                ? 'bg-[#181816] text-[#F4F4F0]'
                : 'border border-[#DFDFD8] bg-white text-[#5C5C57] hover:border-[#181816]'
            }`}
          >
            Semua ({members.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('leaders')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              filterMode === 'leaders'
                ? 'bg-[#181816] text-[#F4F4F0]'
                : 'border border-[#DFDFD8] bg-white text-[#5C5C57] hover:border-[#181816]'
            }`}
          >
            Pemegang #1
          </button>
        </div>
      </div>

      {/* Responsive Roster Grid */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-3xl border border-[#E4E4DE] bg-white p-12 text-center text-sm text-[#6E6E68]">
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
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.38,
                  delay: (idx % 3) * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="warga-card group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-[#E4E4DE] bg-white p-3.5 text-left focus:outline-none"
              >
                <div className="warga-avatar-zoom relative overflow-hidden rounded-2xl bg-[#ECECE6]">
                  <MemberAvatar
                    src={m.avatarUrl}
                    name={m.name}
                    tone={m.tone}
                    className="aspect-[4/4.4] w-full"
                    roundedClassName="rounded-2xl"
                  />
                  <span className="font-mono-label absolute top-3 left-3 rounded-full bg-[#F4F4F0]/90 px-2.5 py-1 text-[10px] font-semibold text-[#181816] backdrop-blur-sm">
                    {String(globalIdx + 1).padStart(2, '0')}
                  </span>

                  {titles.length > 0 && (
                    <span className="absolute right-3 bottom-3 inline-flex max-w-[84%] items-center gap-1 truncate rounded-full bg-[#181816]/90 px-3 py-1 text-[11px] font-medium text-[#EFE6CE] backdrop-blur-sm">
                      <Crown className="h-3 w-3 shrink-0 text-[#E3C068]" />
                      <span className="truncate">
                        #1 {titles[0]}
                        {titles.length > 1 ? ` +${titles.length - 1}` : ''}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col px-1.5 pt-4 pb-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl font-bold tracking-tight text-[#181816]">
                        {m.nickname}
                      </h2>
                      {m.name !== m.nickname && (
                        <p className="truncate text-xs text-[#73736D]">{m.name}</p>
                      )}
                    </div>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9A9A93] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#181816]" />
                  </div>

                  {m.role && (
                    <div className="mt-2.5">
                      <span className="inline-block rounded-full border border-[#E6E6DF] bg-[#F7F7F4] px-2.5 py-0.5 text-[11px] font-medium text-[#4A4A46]">
                        {m.role}
                      </span>
                    </div>
                  )}

                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#5E5E59]">
                    {m.bio}
                  </p>

                  {igUrl && (
                    <div className="mt-auto pt-3.5">
                      <a
                        href={igUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="warga-ig-handle font-mono-label inline-flex items-center gap-1.5 rounded-full border border-[#E4E4DE] bg-[#FAF9F6] px-3 py-1.5 text-[11px] font-medium text-[#181816] transition hover:border-[#181816] hover:bg-[#181816] hover:text-[#F4F4F0]"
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

      {/* Member Detail Modal */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedMember(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E4E4DE] bg-[#F8F8F5] p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                  <MemberAvatar
                    src={selectedMember.avatarUrl}
                    name={selectedMember.name}
                    tone={selectedMember.tone}
                    className="h-16 w-16 sm:h-20 sm:w-20"
                    roundedClassName="rounded-2xl"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-xl font-bold text-[#181816] sm:text-2xl">
                      {selectedMember.name}
                    </h3>
                    {selectedMember.role && (
                      <span className="mt-1 inline-block rounded-full border border-[#DFDFD8] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#4A4A46]">
                        {selectedMember.role}
                      </span>
                    )}
                    {getInstagramUrl(selectedMember.instagram) && (
                      <div className="mt-2">
                        <a
                          href={getInstagramUrl(selectedMember.instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-label inline-flex items-center gap-1.5 rounded-full bg-[#181816] px-3 py-1 text-[11px] font-medium text-[#F4F4F0] transition hover:bg-[#2E2E2B]"
                        >
                          <Instagram className="h-3 w-3" />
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
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#52524E] transition hover:border-[#181816] hover:text-[#181816]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedMember.bio && (
                <p className="mt-4 rounded-2xl border border-[#E8E8E2] bg-white p-4 text-sm leading-relaxed text-[#454541]">
                  “{selectedMember.bio}”
                </p>
              )}

              <div className="mt-5">
                <span className="font-mono-label mb-2.5 block text-[11px] font-medium tracking-widest text-[#777770] uppercase">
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
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6E6DF] bg-white px-4 py-3 text-left transition hover:border-[#181816]"
                      >
                        <span className="truncate text-sm font-semibold text-[#181816]">
                          {cat.name}
                        </span>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="font-mono-label text-xs text-[#6E6E68]">
                            {entry.score} pts
                          </span>
                          <span
                            className={`font-mono-label rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              entry.rank === 1
                                ? 'bg-[#181816] text-[#E6C56F]'
                                : entry.rank === 2
                                ? 'bg-[#E5E9EF] text-[#334155]'
                                : entry.rank === 3
                                ? 'bg-[#F0E2D6] text-[#7A4B2E]'
                                : 'bg-[#F2F2EE] text-[#5C5C57]'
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
