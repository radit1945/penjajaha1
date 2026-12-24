import type { Category, CircleProfile, EditorialTone, RankedMember } from '../types';
import { formatInstagramHandle } from './social';

export type ShareGraphicMode = 'story' | 'sticker';
export type StoryTheme = 'paper' | 'obsidian' | 'warti';
export type StickerStyle = 'light-float' | 'dark-float' | 'glass-widget';

export interface RenderShareGraphicOptions {
  mode: ShareGraphicMode;
  storyTheme: StoryTheme;
  stickerStyle: StickerStyle;
  category: Category;
  topThree: RankedMember[];
  circle: CircleProfile;
}

export interface RenderedShareGraphic {
  blob: Blob;
  width: number;
  height: number;
  filename: string;
}

const TONE_HEX: Record<EditorialTone, { bg: string; fg: string }> = {
  stone: { bg: '#E6E4DD', fg: '#3E3D37' },
  sage: { bg: '#DCE5DD', fg: '#2C4233' },
  terracotta: { bg: '#EBDDD4', fg: '#6C3D28' },
  slate: { bg: '#DCE2EA', fg: '#2E3D52' },
  ochre: { bg: '#EFE5CA', fg: '#604B1B' },
};

const FONT_DISPLAY = '"Bricolage Grotesque", system-ui, -apple-system, sans-serif';
const FONT_SANS = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

async function loadImageSafe(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return null;

  return new Promise((resolve) => {
    const img = new Image();
    // Same-origin assets & data URLs do not need CORS headers, remote URLs (e.g., Supabase public bucket) need anonymous CORS
    const isDataOrRelative = src.startsWith('data:') || src.startsWith('/') || src.startsWith('blob:');
    if (!isDataOrRelative) {
      img.crossOrigin = 'anonymous';
    }

    const timer = window.setTimeout(() => {
      resolve(null);
    }, 6000);

    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };

    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  options: {
    font: string;
    bgColor: string;
    textColor: string;
    borderColor?: string;
    paddingX?: number;
    height?: number;
    maxWidth?: number;
  }
): number {
  const {
    font,
    bgColor,
    textColor,
    borderColor,
    paddingX = 22,
    height = 42,
    maxWidth = 600,
  } = options;

  ctx.save();
  ctx.font = font;
  const label = truncateText(ctx, text, maxWidth - paddingX * 2);
  const textWidth = ctx.measureText(label).width;
  const width = Math.min(maxWidth, Math.ceil(textWidth + paddingX * 2));

  drawRoundedRectPath(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = bgColor;
  ctx.fill();

  if (borderColor) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  }

  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + paddingX, y + height / 2 + 1);
  ctx.restore();
  return width;
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const remaining = words.slice(i).join(' ');
        lines.push(truncateText(ctx, remaining, maxWidth));
        return lines;
      }
    }
  }
  lines.push(truncateText(ctx, current, maxWidth));
  return lines.slice(0, maxLines);
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '?'
  );
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  member: RankedMember,
  x: number,
  y: number,
  size: number,
  radius: number,
  ringColor: string,
  ringWidth = 4
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, radius);
  ctx.clip();

  if (img) {
    const srcRatio = img.naturalWidth / img.naturalHeight;
    let drawW = size;
    let drawH = size;
    let offsetX = x;
    let offsetY = y;

    if (srcRatio > 1) {
      drawW = size * srcRatio;
      offsetX = x - (drawW - size) / 2;
    } else if (srcRatio < 1) {
      drawH = size / srcRatio;
      offsetY = y - (drawH - size) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    const palette = TONE_HEX[member.tone] ?? TONE_HEX.stone;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = palette.fg;
    ctx.font = `700 ${Math.round(size * 0.36)}px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(member.name), x + size / 2, y + size / 2 + 2);
  }
  ctx.restore();

  if (ringWidth > 0) {
    ctx.save();
    drawRoundedRectPath(ctx, x, y, size, size, radius);
    ctx.lineWidth = ringWidth;
    ctx.strokeStyle = ringColor;
    ctx.stroke();
    ctx.restore();
  }
}

function drawCrownBadge(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  radius: number,
  borderColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#E3C068';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Crisp minimalist 3-point crown vector inside the badge
  const w = radius * 1.1;
  const h = radius * 0.78;
  const left = centerX - w / 2;
  const right = centerX + w / 2;
  const bottom = centerY + h * 0.44;
  const top = centerY - h * 0.48;
  const midY = centerY + h * 0.04;

  ctx.beginPath();
  ctx.moveTo(left + w * 0.08, bottom);
  ctx.lineTo(left, top + h * 0.18);
  ctx.lineTo(centerX - w * 0.22, midY);
  ctx.lineTo(centerX, top);
  ctx.lineTo(centerX + w * 0.22, midY);
  ctx.lineTo(right, top + h * 0.18);
  ctx.lineTo(right - w * 0.08, bottom);
  ctx.closePath();

  ctx.fillStyle = '#181816';
  ctx.fill();
  ctx.restore();
}

function drawLogoContain(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  boxSize: number
) {
  if (!logo) return;
  const ratio = logo.naturalWidth / logo.naturalHeight;
  let w = boxSize;
  let h = boxSize;
  if (ratio > 1) {
    h = boxSize / ratio;
  } else {
    w = boxSize * ratio;
  }
  const dx = x + (boxSize - w) / 2;
  const dy = y + (boxSize - h) / 2;
  ctx.drawImage(logo, dx, dy, w, h);
}

interface StoryPalette {
  canvasBgTop: string;
  canvasBgBottom: string;
  ambientGlow: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  titleColor: string;
  mutedColor: string;
  divider: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  rank1Bg: string;
  rank1Border: string;
  rank1Name: string;
  rank1Sub: string;
  rank2Bg: string;
  rank2Border: string;
  rank2BadgeBg: string;
  rank2BadgeText: string;
  rank2Name: string;
  rank2Sub: string;
  rank2Score: string;
  rank3Bg: string;
  rank3Border: string;
  rank3BadgeBg: string;
  rank3BadgeText: string;
  rank3Name: string;
  rank3Sub: string;
  rank3Score: string;
  topBrandColor: string;
  topSubColor: string;
  bottomHintColor: string;
}

const STORY_PALETTES: Record<StoryTheme, StoryPalette> = {
  paper: {
    canvasBgTop: '#F7F7F3',
    canvasBgBottom: '#EAEAE3',
    ambientGlow: 'rgba(227, 192, 104, 0.16)',
    cardBg: '#FFFFFF',
    cardBorder: '#E1E1D9',
    cardShadow: 'rgba(24, 24, 22, 0.10)',
    titleColor: '#181816',
    mutedColor: '#767670',
    divider: '#EAEAE3',
    pillBg: '#F4F4F0',
    pillText: '#55554F',
    pillBorder: '#DFDFD8',
    rank1Bg: '#181816',
    rank1Border: '#2E2E29',
    rank1Name: '#FFFFFF',
    rank1Sub: '#E3C068',
    rank2Bg: '#ECEFF4',
    rank2Border: '#CFD7E2',
    rank2BadgeBg: '#475569',
    rank2BadgeText: '#FFFFFF',
    rank2Name: '#181816',
    rank2Sub: '#5A6678',
    rank2Score: '#1E293B',
    rank3Bg: '#F5ECE4',
    rank3Border: '#E1C8B4',
    rank3BadgeBg: '#8F5938',
    rank3BadgeText: '#FFFFFF',
    rank3Name: '#181816',
    rank3Sub: '#7A5D4B',
    rank3Score: '#3D2516',
    topBrandColor: '#181816',
    topSubColor: '#6E6E68',
    bottomHintColor: '#6E6E68',
  },
  obsidian: {
    canvasBgTop: '#191917',
    canvasBgBottom: '#0E0E0D',
    ambientGlow: 'rgba(227, 192, 104, 0.14)',
    cardBg: '#1E1E1B',
    cardBorder: 'rgba(255, 255, 255, 0.10)',
    cardShadow: 'rgba(0, 0, 0, 0.45)',
    titleColor: '#F7F7F2',
    mutedColor: '#9C9C93',
    divider: 'rgba(255, 255, 255, 0.09)',
    pillBg: 'rgba(255, 255, 255, 0.07)',
    pillText: '#CFCFC7',
    pillBorder: 'rgba(255, 255, 255, 0.12)',
    rank1Bg: '#11110F',
    rank1Border: 'rgba(227, 192, 104, 0.50)',
    rank1Name: '#FFFFFF',
    rank1Sub: '#E3C068',
    rank2Bg: '#252931',
    rank2Border: 'rgba(184, 196, 212, 0.24)',
    rank2BadgeBg: '#64748B',
    rank2BadgeText: '#FFFFFF',
    rank2Name: '#F3F5F8',
    rank2Sub: '#A9B6C9',
    rank2Score: '#E2E8F0',
    rank3Bg: '#2B231D',
    rank3Border: 'rgba(212, 179, 153, 0.26)',
    rank3BadgeBg: '#A66B47',
    rank3BadgeText: '#FFFFFF',
    rank3Name: '#F8EFE8',
    rank3Sub: '#D0B29B',
    rank3Score: '#F0D8C4',
    topBrandColor: '#F6F6F2',
    topSubColor: '#9C9C93',
    bottomHintColor: '#8E8E86',
  },
  warti: {
    canvasBgTop: '#1E3328',
    canvasBgBottom: '#111E18',
    ambientGlow: 'rgba(227, 192, 104, 0.18)',
    cardBg: '#F6F5EE',
    cardBorder: 'rgba(227, 192, 104, 0.40)',
    cardShadow: 'rgba(8, 16, 12, 0.42)',
    titleColor: '#16241D',
    mutedColor: '#5B6B62',
    divider: '#E2E3DA',
    pillBg: '#E8EDE8',
    pillText: '#2A4336',
    pillBorder: '#D1DDD3',
    rank1Bg: '#16261E',
    rank1Border: '#2D483A',
    rank1Name: '#FFFFFF',
    rank1Sub: '#E3C068',
    rank2Bg: '#EBF0F3',
    rank2Border: '#C7D3DC',
    rank2BadgeBg: '#475569',
    rank2BadgeText: '#FFFFFF',
    rank2Name: '#181816',
    rank2Sub: '#5A6678',
    rank2Score: '#1E293B',
    rank3Bg: '#F4EBE2',
    rank3Border: '#DEC4AE',
    rank3BadgeBg: '#8F5938',
    rank3BadgeText: '#FFFFFF',
    rank3Name: '#181816',
    rank3Sub: '#7A5D4B',
    rank3Score: '#3D2516',
    topBrandColor: '#F6F5EE',
    topSubColor: '#A9C2B3',
    bottomHintColor: '#A9C2B3',
  },
};

async function drawStoryCard(
  canvas: HTMLCanvasElement,
  options: RenderShareGraphicOptions,
  logoImg: HTMLImageElement | null,
  avatarImgs: (HTMLImageElement | null)[]
) {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const p = STORY_PALETTES[options.storyTheme];
  const { category, topThree, circle } = options;

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, p.canvasBgTop);
  bgGrad.addColorStop(1, p.canvasBgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient glow behind center card (editorial, not neon)
  const radGrad = ctx.createRadialGradient(W / 2, H * 0.44, 60, W / 2, H * 0.44, 640);
  radGrad.addColorStop(0, p.ambientGlow);
  radGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative hairline grid accent in background
  ctx.save();
  ctx.strokeStyle =
    options.storyTheme === 'paper' ? 'rgba(24,24,22,0.035)' : 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(88, 0);
  ctx.lineTo(88, H);
  ctx.moveTo(W - 88, 0);
  ctx.lineTo(W - 88, H);
  ctx.stroke();
  ctx.restore();

  // 2. Top Brand Strip (within IG Story safe area, optically balanced)
  const topY = 264;
  const cardX = 88;
  const cardW = W - cardX * 2; // 904

  if (logoImg) {
    drawLogoContain(ctx, logoImg, cardX, topY - 8, 72);
  }
  const brandTextX = logoImg ? cardX + 86 : cardX;
  ctx.fillStyle = p.topBrandColor;
  ctx.font = `800 32px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(circle.name || 'penjajaha1', brandTextX, topY + 2);

  ctx.fillStyle = p.topSubColor;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillText(
    `${circle.established || 'EST. 2022'} · ${circle.basecamp || 'WARTI'}`.toUpperCase(),
    brandTextX,
    topY + 42
  );

  // Right badge in top strip
  const topBadgeLabel = 'TOP 3 KLASEMEN';
  ctx.font = `600 19px ${FONT_MONO}`;
  const topBadgeW = ctx.measureText(topBadgeLabel).width + 38;
  drawPill(ctx, cardX + cardW - topBadgeW, topY + 12, topBadgeLabel, {
    font: `600 19px ${FONT_MONO}`,
    bgColor: options.storyTheme === 'paper' ? '#181816' : 'rgba(227, 192, 104, 0.16)',
    textColor: '#E3C068',
    borderColor: options.storyTheme === 'paper' ? undefined : 'rgba(227, 192, 104, 0.45)',
    paddingX: 19,
    height: 44,
  });

  // 3. Main Spotify-inspired Center Card (optically centered in 9:16 frame)
  const cardY = 388;
  const cardPad = 52;
  const innerW = cardW - cardPad * 2; // 800

  // Compute dynamic card height based on how many members are in topThree (1 to 3)
  ctx.font = `800 62px ${FONT_DISPLAY}`;
  const titleLines = wrapLines(ctx, category.name, innerW, 2);
  const titleBlockH = titleLines.length * 70;
  const hasRank1 = topThree.length >= 1;
  const hasRank2 = topThree.length >= 2;
  const hasRank3 = topThree.length >= 3;

  const rank1H = hasRank1 ? 306 : 0;
  const rank2H = hasRank2 ? 176 : 0;
  const rank3H = hasRank3 ? 176 : 0;
  const gapsH = (hasRank2 ? 22 : 0) + (hasRank3 ? 22 : 0);
  const cardH = Math.max(
    680,
    cardPad + 34 + titleBlockH + 66 + 26 + rank1H + rank2H + rank3H + gapsH + 92 + cardPad
  );

  // Card drop shadow + surface
  ctx.save();
  ctx.shadowColor = p.cardShadow;
  ctx.shadowBlur = 64;
  ctx.shadowOffsetY = 28;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 48);
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.cardBorder;
  ctx.stroke();

  // Inside card: Category eyebrow & title
  let cursorY = cardY + cardPad;
  const innerX = cardX + cardPad;

  ctx.fillStyle = p.mutedColor;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('KLASEMEN RESMI · PERINGKAT 1–3', innerX, cursorY);
  cursorY += 36;

  ctx.fillStyle = p.titleColor;
  ctx.font = `800 62px ${FONT_DISPLAY}`;
  for (const line of titleLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += 70;
  }

  cursorY += 10;
  const noteText = category.updateNote?.trim() || 'Data Resmi Admin Circle';
  drawPill(ctx, innerX, cursorY, noteText, {
    font: `500 20px ${FONT_MONO}`,
    bgColor: p.pillBg,
    textColor: p.pillText,
    borderColor: p.pillBorder,
    paddingX: 20,
    height: 44,
    maxWidth: innerW,
  });
  cursorY += 72;

  // Rank #1 Featured Card (larger + gold crown on photo frame)
  if (hasRank1) {
    const m1 = topThree[0];
    const r1Y = cursorY;
    drawRoundedRectPath(ctx, innerX, r1Y, innerW, rank1H, 34);
    ctx.fillStyle = p.rank1Bg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = p.rank1Border;
    ctx.stroke();

    // Subtle warm radial glow in top-left of #1 card
    ctx.save();
    drawRoundedRectPath(ctx, innerX, r1Y, innerW, rank1H, 34);
    ctx.clip();
    const g1 = ctx.createRadialGradient(
      innerX + 140,
      r1Y + 120,
      10,
      innerX + 140,
      r1Y + 120,
      360
    );
    g1.addColorStop(0, 'rgba(227, 192, 104, 0.16)');
    g1.addColorStop(1, 'rgba(227, 192, 104, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(innerX, r1Y, innerW, rank1H);
    ctx.restore();

    const photoSize = 192;
    const photoX = innerX + 36;
    const photoY = r1Y + 68;
    drawAvatar(ctx, avatarImgs[0], m1, photoX, photoY, photoSize, 28, '#E3C068', 5);
    drawCrownBadge(ctx, photoX + photoSize / 2, photoY - 2, 26, p.rank1Bg);

    const textX = photoX + photoSize + 34;
    const rightAreaW = 162;
    const textMaxW = innerX + innerW - textX - rightAreaW - 24;

    drawPill(ctx, textX, r1Y + 46, '#01 · PERINGKAT SATU', {
      font: `700 18px ${FONT_MONO}`,
      bgColor: '#E3C068',
      textColor: '#181816',
      paddingX: 18,
      height: 38,
      maxWidth: textMaxW + 60,
    });

    ctx.fillStyle = p.rank1Name;
    ctx.font = `800 50px ${FONT_DISPLAY}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(truncateText(ctx, m1.nickname, textMaxW), textX, r1Y + 104);

    const ig1 = formatInstagramHandle(m1.instagram);
    if (ig1) {
      ctx.fillStyle = p.rank1Sub;
      ctx.font = `500 24px ${FONT_MONO}`;
      ctx.fillText(truncateText(ctx, ig1, textMaxW), textX, r1Y + 168);
    }

    // Category label line under handle on #1
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.font = `500 20px ${FONT_SANS}`;
    ctx.fillText(truncateText(ctx, category.name, textMaxW), textX, r1Y + 216);

    // Score on right
    const scoreRightX = innerX + innerW - 36;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.50)';
    ctx.font = `500 17px ${FONT_MONO}`;
    ctx.fillText('SKOR', scoreRightX, r1Y + 96);

    ctx.fillStyle = '#E3C068';
    ctx.font = `800 72px ${FONT_DISPLAY}`;
    ctx.fillText(String(m1.score), scoreRightX, r1Y + 122);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.font = `500 20px ${FONT_MONO}`;
    ctx.fillText('pts', scoreRightX, r1Y + 204);
    ctx.textAlign = 'left';

    cursorY += rank1H + 22;
  }

  // Rank #2 & #3 Rows
  const subRows: Array<{
    member: RankedMember;
    img: HTMLImageElement | null;
    rankNum: string;
    rankLabel: string;
    bg: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    nameColor: string;
    subColor: string;
    scoreColor: string;
    ringColor: string;
  }> = [];

  if (hasRank2) {
    subRows.push({
      member: topThree[1],
      img: avatarImgs[1],
      rankNum: '02',
      rankLabel: `PERINGKAT DUA · ${category.name.toUpperCase()}`,
      bg: p.rank2Bg,
      border: p.rank2Border,
      badgeBg: p.rank2BadgeBg,
      badgeText: p.rank2BadgeText,
      nameColor: p.rank2Name,
      subColor: p.rank2Sub,
      scoreColor: p.rank2Score,
      ringColor: '#B8C4D4',
    });
  }
  if (hasRank3) {
    subRows.push({
      member: topThree[2],
      img: avatarImgs[2],
      rankNum: '03',
      rankLabel: `PERINGKAT TIGA · ${category.name.toUpperCase()}`,
      bg: p.rank3Bg,
      border: p.rank3Border,
      badgeBg: p.rank3BadgeBg,
      badgeText: p.rank3BadgeText,
      nameColor: p.rank3Name,
      subColor: p.rank3Sub,
      scoreColor: p.rank3Score,
      ringColor: '#D4B399',
    });
  }

  for (const row of subRows) {
    const rowY = cursorY;
    const rowH = 176;
    drawRoundedRectPath(ctx, innerX, rowY, innerW, rowH, 28);
    ctx.fillStyle = row.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = row.border;
    ctx.stroke();

    // Rank circle badge
    const badgeX = innerX + 32;
    const badgeY = rowY + rowH / 2;
    ctx.beginPath();
    ctx.arc(badgeX + 26, badgeY, 26, 0, Math.PI * 2);
    ctx.fillStyle = row.badgeBg;
    ctx.fill();
    ctx.fillStyle = row.badgeText;
    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(row.rankNum, badgeX + 26, badgeY + 1);

    // Avatar
    const avSize = 114;
    const avX = badgeX + 74;
    const avY = rowY + (rowH - avSize) / 2;
    drawAvatar(ctx, row.img, row.member, avX, avY, avSize, 20, row.ringColor, 3);

    // Member info
    const infoX = avX + avSize + 26;
    const infoMaxW = innerX + innerW - infoX - 150;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = row.subColor;
    ctx.font = `600 16px ${FONT_MONO}`;
    ctx.fillText(truncateText(ctx, row.rankLabel, infoMaxW), infoX, rowY + 34);

    ctx.fillStyle = row.nameColor;
    ctx.font = `800 38px ${FONT_DISPLAY}`;
    ctx.fillText(truncateText(ctx, row.member.nickname, infoMaxW), infoX, rowY + 62);

    const igHandle = formatInstagramHandle(row.member.instagram);
    if (igHandle) {
      ctx.fillStyle = row.subColor;
      ctx.font = `500 21px ${FONT_MONO}`;
      ctx.fillText(truncateText(ctx, igHandle, infoMaxW), infoX, rowY + 114);
    }

    // Score
    const scoreX = innerX + innerW - 34;
    ctx.textAlign = 'right';
    ctx.fillStyle = row.scoreColor;
    ctx.font = `800 48px ${FONT_DISPLAY}`;
    ctx.fillText(String(row.member.score), scoreX, rowY + 52);

    ctx.fillStyle = row.subColor;
    ctx.font = `500 18px ${FONT_MONO}`;
    ctx.fillText('pts', scoreX, rowY + 108);
    ctx.textAlign = 'left';

    cursorY += rowH + 22;
  }

  // Card Footer Divider + Branding
  const footerLineY = cardY + cardH - 96;
  ctx.strokeStyle = p.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerLineY);
  ctx.lineTo(innerX + innerW, footerLineY);
  ctx.stroke();

  const circleIg = formatInstagramHandle(circle.instagram) || '@penjajaha1';
  ctx.fillStyle = p.titleColor;
  ctx.font = `700 23px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(circleIg, innerX, footerLineY + 46);

  ctx.fillStyle = p.mutedColor;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${circle.school || 'MAN 2 Kota Bekasi'} · ${circle.established || 'EST. 2022'}`,
    innerX + innerW,
    footerLineY + 46
  );

  // 4. Bottom subtle strip below card (leaves room for IG Link Sticker!)
  const bottomY = Math.min(H - 184, cardY + cardH + 68);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = p.bottomHintColor;
  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillText('KLASEMEN LENGKAP ADA DI WEB PENJAJAHA1', W / 2, bottomY);
}

/**
 * Mode 2: Strava-inspired Floating Transparent PNG Sticker
 * True alpha=0 background so users can paste/overlay directly onto any IG Story photo or video!
 */
async function drawFloatingSticker(
  canvas: HTMLCanvasElement,
  options: RenderShareGraphicOptions,
  logoImg: HTMLImageElement | null,
  avatarImgs: (HTMLImageElement | null)[]
) {
  const { category, topThree, circle, stickerStyle } = options;
  const W = 1040;
  const padX = 56;
  const padY = 56;
  const innerW = W - padX * 2; // 928

  // Measure title lines first to compute tight sticker height
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  let titleLineCount = 1;
  if (mCtx) {
    mCtx.font = `800 62px ${FONT_DISPLAY}`;
    titleLineCount = wrapLines(mCtx, category.name, innerW, 2).length;
  }

  const headerH = 88 + titleLineCount * 68 + 38;
  const r1H = topThree.length >= 1 ? 216 : 0;
  const r2H = topThree.length >= 2 ? 132 : 0;
  const r3H = topThree.length >= 3 ? 132 : 0;
  const rowGaps = (topThree.length >= 2 ? 22 : 0) + (topThree.length >= 3 ? 18 : 0);
  const footerH = 74;
  const H = padY * 2 + headerH + r1H + r2H + r3H + rowGaps + footerH;

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Ensure 100% transparent canvas background
  ctx.clearRect(0, 0, W, H);

  const isLight = stickerStyle === 'light-float';
  const isDark = stickerStyle === 'dark-float';
  const isGlass = stickerStyle === 'glass-widget';

  // For Glass Widget style, draw floating rounded frosted card while outer margin stays 100% transparent!
  if (isGlass) {
    ctx.save();
    drawRoundedRectPath(ctx, 20, 20, W - 40, H - 40, 48);
    ctx.fillStyle = 'rgba(18, 18, 16, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.stroke();
    ctx.restore();
  }

  const setTextShadow = (enabled: boolean) => {
    if (!enabled || isGlass) {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      return;
    }
    if (isLight) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 3;
    } else if (isDark) {
      ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 0;
    }
  };

  const fgPrimary = isDark ? '#141412' : '#FFFFFF';
  const fgMuted = isDark ? 'rgba(20, 20, 18, 0.74)' : 'rgba(255, 255, 255, 0.78)';
  const dividerColor = isDark ? 'rgba(20, 20, 18, 0.22)' : 'rgba(255, 255, 255, 0.28)';
  const goldAccent = isDark ? '#9A7214' : '#E3C068';

  let cursorY = padY;

  // Header: Logo + Brand + TOP 3 pill
  if (logoImg) {
    ctx.save();
    setTextShadow(true);
    drawLogoContain(ctx, logoImg, padX, cursorY - 6, 62);
    ctx.restore();
  }
  const brandX = logoImg ? padX + 76 : padX;

  ctx.save();
  setTextShadow(true);
  ctx.fillStyle = fgPrimary;
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(circle.name || 'penjajaha1', brandX, cursorY + 2);

  ctx.fillStyle = fgMuted;
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText('TOP 3 KLASEMEN RESMI', brandX, cursorY + 36);
  ctx.restore();

  // Right eyebrow period pill
  const periodLabel = (category.updateNote || 'RESMI').slice(0, 26);
  ctx.font = `600 18px ${FONT_MONO}`;
  const periodW = Math.min(340, ctx.measureText(periodLabel).width + 34);
  drawPill(ctx, padX + innerW - periodW, cursorY + 10, periodLabel, {
    font: `600 18px ${FONT_MONO}`,
    bgColor: isDark ? 'rgba(20, 20, 18, 0.10)' : 'rgba(255, 255, 255, 0.14)',
    textColor: fgPrimary,
    borderColor: isDark ? 'rgba(20, 20, 18, 0.25)' : 'rgba(255, 255, 255, 0.34)',
    paddingX: 17,
    height: 40,
    maxWidth: 340,
  });

  cursorY += 86;

  // Category Title (large Strava-style display headline)
  ctx.save();
  setTextShadow(true);
  ctx.fillStyle = fgPrimary;
  ctx.font = `800 62px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const titleLines = wrapLines(ctx, category.name, innerW, 2);
  for (const line of titleLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 68;
  }
  ctx.restore();

  // Crisp accent bar under title
  cursorY += 12;
  ctx.fillStyle = '#E3C068';
  drawRoundedRectPath(ctx, padX, cursorY, 92, 6, 3);
  ctx.fill();
  ctx.fillStyle = dividerColor;
  ctx.fillRect(padX + 106, cursorY + 2, innerW - 106, 2);
  cursorY += 28;

  // #01 Featured Floating Row (with gold crown on photo frame)
  if (topThree.length >= 1) {
    const m1 = topThree[0];
    const rowY = cursorY;

    // For Glass style, highlight #1 subtly; for pure Strava float, keep completely open/transparent!
    if (isGlass) {
      drawRoundedRectPath(ctx, padX - 8, rowY, innerW + 16, r1H, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(227, 192, 104, 0.45)';
      ctx.stroke();
    }

    const avSize = 152;
    const avX = padX + (isGlass ? 18 : 0);
    const avY = rowY + 38;

    ctx.save();
    if (!isGlass) {
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    drawAvatar(ctx, avatarImgs[0], m1, avX, avY, avSize, 26, '#E3C068', 5);
    ctx.restore();

    drawCrownBadge(
      ctx,
      avX + avSize / 2,
      avY - 2,
      24,
      isDark ? '#FFFFFF' : '#181816'
    );

    const textX = avX + avSize + 30;
    const scoreAreaW = 178;
    const textMaxW = padX + innerW - textX - scoreAreaW;

    drawPill(ctx, textX, rowY + 34, '#01 · PERINGKAT SATU', {
      font: `700 17px ${FONT_MONO}`,
      bgColor: '#E3C068',
      textColor: '#181816',
      paddingX: 16,
      height: 36,
      maxWidth: textMaxW + 40,
    });

    ctx.save();
    setTextShadow(true);
    ctx.fillStyle = fgPrimary;
    ctx.font = `800 52px ${FONT_DISPLAY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(truncateText(ctx, m1.nickname, textMaxW), textX, rowY + 84);

    const ig1 = formatInstagramHandle(m1.instagram);
    if (ig1) {
      ctx.fillStyle = goldAccent;
      ctx.font = `600 24px ${FONT_MONO}`;
      ctx.fillText(truncateText(ctx, ig1, textMaxW), textX, rowY + 148);
    }

    // Score on right
    const scoreX = padX + innerW - (isGlass ? 18 : 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = goldAccent;
    ctx.font = `800 74px ${FONT_DISPLAY}`;
    ctx.fillText(String(m1.score), scoreX, rowY + 62);

    ctx.fillStyle = fgMuted;
    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.fillText('PTS', scoreX, rowY + 144);
    ctx.restore();

    cursorY += r1H + 22;
  }

  // #02 & #03 Floating Compact Rows
  const otherRanks = topThree.slice(1, 3);
  otherRanks.forEach((member, idx) => {
    const rankIndex = idx + 2; // 2 or 3
    const rowY = cursorY;
    const rowH = 132;
    const img = avatarImgs[idx + 1];

    if (isGlass) {
      drawRoundedRectPath(ctx, padX - 8, rowY, innerW + 16, rowH, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();
    } else {
      // Hairline divider between floating rows
      ctx.fillStyle = dividerColor;
      ctx.fillRect(padX, rowY, innerW, 1.5);
    }

    const badgeBg = rankIndex === 2 ? '#64748B' : '#A66B47';
    const ringCol = rankIndex === 2 ? '#CBD5E1' : '#DFB99B';
    const rankLabel = rankIndex === 2 ? 'PERINGKAT DUA' : 'PERINGKAT TIGA';

    const leftPad = padX + (isGlass ? 18 : 0);
    // Rank pill circle
    ctx.beginPath();
    ctx.arc(leftPad + 24, rowY + rowH / 2, 24, 0, Math.PI * 2);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${rankIndex}`, leftPad + 24, rowY + rowH / 2 + 1);

    // Avatar
    const avSize = 90;
    const avX = leftPad + 66;
    const avY = rowY + (rowH - avSize) / 2;
    drawAvatar(ctx, img, member, avX, avY, avSize, 18, ringCol, 3);

    // Name & handle
    const infoX = avX + avSize + 24;
    const infoMaxW = padX + innerW - infoX - 156;
    ctx.save();
    setTextShadow(true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = fgMuted;
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillText(rankLabel, infoX, rowY + 20);

    ctx.fillStyle = fgPrimary;
    ctx.font = `800 36px ${FONT_DISPLAY}`;
    ctx.fillText(truncateText(ctx, member.nickname, infoMaxW), infoX, rowY + 44);

    const igHandle = formatInstagramHandle(member.instagram);
    if (igHandle) {
      ctx.fillStyle = fgMuted;
      ctx.font = `500 20px ${FONT_MONO}`;
      ctx.fillText(truncateText(ctx, igHandle, infoMaxW), infoX, rowY + 90);
    }

    // Score
    const scoreX = padX + innerW - (isGlass ? 18 : 0);
    ctx.textAlign = 'right';
    ctx.fillStyle = fgPrimary;
    ctx.font = `800 48px ${FONT_DISPLAY}`;
    ctx.fillText(String(member.score), scoreX, rowY + 34);

    ctx.fillStyle = fgMuted;
    ctx.font = `600 17px ${FONT_MONO}`;
    ctx.fillText('PTS', scoreX, rowY + 88);
    ctx.restore();

    cursorY += rowH + 18;
  });

  // Footer micro signature
  const footY = H - padY - 34;
  ctx.fillStyle = dividerColor;
  ctx.fillRect(padX, footY - 18, innerW, 1.5);

  ctx.save();
  setTextShadow(true);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = fgPrimary;
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText(formatInstagramHandle(circle.instagram) || '@penjajaha1', padX, footY);

  ctx.textAlign = 'right';
  ctx.fillStyle = fgMuted;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillText(
    `${circle.school || 'MAN 2 Kota Bekasi'} · ${circle.established || 'EST. 2022'}`,
    padX + innerW,
    footY + 2
  );
  ctx.restore();
}

export async function renderShareGraphic(
  options: RenderShareGraphicOptions
): Promise<RenderedShareGraphic> {
  // Ensure webfonts (Bricolage Grotesque, Plus Jakarta Sans, IBM Plex Mono) are ready before drawing
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading timeout
    }
  }

  const topThree = options.topThree.slice(0, 3);
  const [logoImg, ...avatarImgs] = await Promise.all([
    loadImageSafe(options.circle.logoUrl),
    ...topThree.map((m) => loadImageSafe(m.avatarUrl)),
  ]);

  const canvas = document.createElement('canvas');

  if (options.mode === 'story') {
    await drawStoryCard(canvas, { ...options, topThree }, logoImg, avatarImgs);
  } else {
    await drawFloatingSticker(canvas, { ...options, topThree }, logoImg, avatarImgs);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Gagal menghasilkan gambar PNG.'));
      },
      'image/png',
      1
    );
  });

  const slug = options.category.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'klasemen';

  const modeTag = options.mode === 'story' ? `story-${options.storyTheme}` : `stiker-${options.stickerStyle}`;

  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    filename: `penjajaha1-top3-${slug}-${modeTag}.png`,
  };
}
