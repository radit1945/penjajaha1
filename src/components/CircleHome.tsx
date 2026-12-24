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

  return (
    <div className="flex flex-col gap-14 pb-10 sm:gap-20 lg:gap-24">
      {/* HERO — Cerita MAN 2 Kota Bekasi (EST. 2022) & Warti + Kolase Foto */}
      <section className="pt-1 sm:pt-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DE] pb-3.5 sm:mb-6">
          <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#6E6E68] uppercase sm:text-[11px]">
            {circle.school} · {circle.established} — {circle.basecamp}
          </span>
          {circleIgUrl && (
            <a
              href={circleIgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-label inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816]"
            >
              <Instagram className="h-3.5 w-3.5" />
              {circleIgHandle}
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left: Story & Intro */}
          <div className="lg:col-span-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DFDFD8] bg-white px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#214434]" />
              <span className="font-mono-label text-[10px] font-semibold tracking-wider text-[#214434] uppercase sm:text-[11px]">
                Circle {circle.name} · {circle.established}
              </span>
            </div>

            <h1 className="font-display text-[28px] font-extrabold leading-[1.14] tracking-[-0.03em] text-[#181816] sm:text-4xl lg:text-[42px]">
              {circle.tagline}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#5F5F5A] sm:text-[15px]">
              {circle.description}
            </p>

            {/* Quick Facts Strip */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E4E4DE] py-3.5 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-x-6">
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
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onGoToLeaderboard()}
                className="inline-flex items-center gap-2 rounded-full bg-[#181816] px-5 py-2.5 text-sm font-semibold text-[#F4F4F0] transition hover:bg-[#2E2E2B] active:scale-[0.98] sm:px-6 sm:py-3"
              >
                Lihat Klasemen Resmi
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onGoToWarga}
                className="inline-flex items-center gap-2 rounded-full border border-[#D4D4CC] bg-white px-5 py-2.5 text-sm font-semibold text-[#181816] transition hover:border-[#181816] active:scale-[0.98] sm:py-3"
              >
                Lihat Wajah Warga
              </button>
              {circleIgUrl && (
                <a
                  href={circleIgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-4 py-2.5 text-sm font-semibold text-[#181816] transition hover:border-[#181816] sm:py-3"
                >
                  <Instagram className="h-4 w-4" />
                  {circleIgHandle}
                </a>
              )}
            </div>
          </div>

          {/* Right: Kolase Kebersamaan */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#E4E4DE] bg-white p-2.5 shadow-[0_18px_40px_-28px_rgba(24,24,22,0.28)] sm:p-3">
              {circle.coverImageUrl ? (
                <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#EAEAE4]">
                  <img
                    src={circle.coverImageUrl}
                    alt={`Kebersamaan ${circle.name} ${circle.school}`}
                    className="h-full w-full object-cover"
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
          </div>
        </div>
      </section>

      {/* SECTION 01: Foto Kebersamaan */}
      <GalleryCarousel slides={gallery} />

      {/* SECTION 02: Cuplikan Wajah Warga */}
      <section>
        <div className="mb-6 flex flex-col justify-between gap-2 border-b border-[#E4E4DE] pb-4 sm:mb-7 sm:flex-row sm:items-end">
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
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816] sm:self-auto"
          >
            Lihat semua {members.length} Warga
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {members.slice(0, 5).map((m, idx) => {
            const titles = memberTitles[m.id] ?? [];
            const igUrl = getInstagramUrl(m.instagram);
            const igHandle = formatInstagramHandle(m.instagram);
            return (
              <div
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
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E4E4DE] bg-white p-2.5 text-left transition hover:border-[#181816] focus:outline-none sm:rounded-3xl sm:p-3"
              >
                <div className="relative overflow-hidden rounded-xl bg-[#ECECE6] sm:rounded-2xl">
                  <MemberAvatar
                    src={m.avatarUrl}
                    name={m.name}
                    tone={m.tone}
                    className="aspect-[4/4.6] w-full group-hover:[&_img]:scale-[1.03]"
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
                      className="font-mono-label mt-1.5 inline-flex max-w-full items-center gap-1 truncate text-[10px] font-medium text-[#52524D] underline decoration-[#D4D4CC] underline-offset-2 transition hover:text-[#181816] hover:decoration-[#181816]"
                    >
                      <Instagram className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{igHandle}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 03: Ringkasan Pemegang Takhta Tiap Kategori */}
      <section>
        <div className="mb-6 flex flex-col justify-between gap-2 border-b border-[#E4E4DE] pb-4 sm:mb-7 sm:flex-row sm:items-end">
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
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#181816] underline decoration-[#C8C8C0] underline-offset-4 transition hover:decoration-[#181816] sm:self-auto"
          >
            Buka semua klasemen
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {categories.map((cat, idx) => {
            const top = getRankedMembers(cat.id)[0];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onGoToLeaderboard(cat.id)}
                className="group flex flex-col justify-between rounded-3xl border border-[#E4E4DE] bg-white p-5 text-left transition hover:border-[#181816]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-label text-[10px] font-medium tracking-widest text-[#7E7E78] uppercase">
                      CAT {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#9A9A93] transition group-hover:text-[#181816]" />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#181816]">
                    {cat.name}
                  </h3>
                </div>

                {top ? (
                  <div className="mt-5 flex items-center gap-3 border-t border-[#EFEFEA] pt-4">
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
                  <p className="mt-5 text-xs text-[#888882]">Belum ada data</p>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
