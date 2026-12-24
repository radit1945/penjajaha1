import { useEffect, useState } from 'react';
import type { EditorialTone } from '../types';
import { TONE_BG } from '../data/seed';

interface MemberAvatarProps {
  src?: string;
  name: string;
  tone?: EditorialTone;
  className?: string;
  roundedClassName?: string;
}

export function MemberAvatar({
  src,
  name,
  tone = 'stone',
  className = 'h-12 w-12',
  roundedClassName = 'rounded-2xl',
}: MemberAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const showFallback = !src || imgError;
  const toneClass = TONE_BG[tone] ?? TONE_BG.stone;

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#E7E6E0] ${roundedClassName} ${className}`}
    >
      {showFallback ? (
        <div
          className={`flex h-full w-full items-center justify-center font-display text-lg font-bold select-none ${toneClass}`}
        >
          {initials || '?'}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center transition-transform duration-500 ease-out"
          loading="lazy"
        />
      )}
    </div>
  );
}
