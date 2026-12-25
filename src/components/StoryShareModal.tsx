import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Instagram,
  Link2,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import type { Category, CircleProfile, RankedMember } from '../types';
import {
  renderShareGraphic,
  type RenderedShareGraphic,
  type ShareGraphicMode,
  type StickerStyle,
  type StoryTheme,
} from '../utils/storyRenderer';

interface StoryShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category;
  topThree: RankedMember[];
  circle: CircleProfile;
}

type StickerPreviewBackdrop = 'photo' | 'checker';

const STORY_THEMES: Array<{ id: StoryTheme; label: string; swatch: string }> = [
  { id: 'paper', label: 'Paper', swatch: 'bg-[#F4F4F0] border-[#CFCFC6]' },
  { id: 'obsidian', label: 'Obsidian', swatch: 'bg-[#161614] border-[#33332E]' },
  { id: 'warti', label: 'Warti', swatch: 'bg-[#1D3227] border-[#E3C068]' },
];

const STICKER_STYLES: Array<{ id: StickerStyle; label: string; swatch: string }> = [
  { id: 'light-float', label: 'Putih', swatch: 'bg-[#1C1C1A] ring-1 ring-inset ring-white/45' },
  { id: 'dark-float', label: 'Gelap', swatch: 'bg-[#F2F2EC] border-[#CFCFC6]' },
  { id: 'glass-widget', label: 'Kaca', swatch: 'bg-[#262622]/85 border-white/30' },
];

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function StoryShareModal({
  isOpen,
  onClose,
  category,
  topThree,
  circle,
}: StoryShareModalProps) {
  const [mode, setMode] = useState<ShareGraphicMode>('story');
  const [storyTheme, setStoryTheme] = useState<StoryTheme>('warti');
  const [stickerStyle, setStickerStyle] = useState<StickerStyle>('light-float');
  const [stickerBackdrop, setStickerBackdrop] = useState<StickerPreviewBackdrop>('photo');

  const [rendered, setRendered] = useState<RenderedShareGraphic | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);

  const mobile = useMemo(() => isMobileDevice(), []);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/klasemen?cat=${encodeURIComponent(category.id)}`;
  }, [category.id]);

  const canShareFiles = useMemo(() => {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
    try {
      const dummy = new File([new Blob(['x'], { type: 'image/png' })], 'test.png', {
        type: 'image/png',
      });
      return navigator.canShare({ files: [dummy] });
    } catch {
      return false;
    }
  }, []);

  const canCopyPng = useMemo(() => {
    return (
      typeof navigator !== 'undefined' &&
      typeof window !== 'undefined' &&
      'ClipboardItem' in window &&
      typeof navigator.clipboard?.write === 'function'
    );
  }, []);

  useEffect(() => {
    if (stickerStyle === 'dark-float') {
      setStickerBackdrop('checker');
    } else if (stickerStyle === 'light-float') {
      setStickerBackdrop('photo');
    }
  }, [stickerStyle]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let createdUrl = '';

    setIsRendering(true);
    setRenderError(null);
    setStatusNote(null);

    renderShareGraphic({
      mode,
      storyTheme,
      stickerStyle,
      category,
      topThree,
      circle,
    })
      .then((result) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(result.blob);
        setRendered(result);
        setPreviewUrl(createdUrl);
        setIsRendering(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setRenderError(err instanceof Error ? err.message : 'Gagal membuat gambar.');
        setIsRendering(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [isOpen, mode, storyTheme, stickerStyle, category, topThree, circle]);

  const triggerDownload = useCallback((graphic: RenderedShareGraphic) => {
    const url = URL.createObjectURL(graphic.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = graphic.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, []);

  const handleDownload = useCallback(() => {
    if (!rendered) return;
    triggerDownload(rendered);
    setStatusNote(
      mode === 'sticker'
        ? 'PNG transparan tersimpan. Tambahkan sebagai stiker di atas foto/video IG Story.'
        : 'Story Card 9:16 tersimpan ke perangkat.'
    );
  }, [rendered, triggerDownload, mode]);

  const handleNativeShare = useCallback(async () => {
    if (!rendered || !canShareFiles) return;
    setStatusNote(null);
    const file = new File([rendered.blob], rendered.filename, { type: 'image/png' });
    try {
      await navigator.share({
        files: [file],
        title: `Top 3 ${category.name} · ${circle.name}`,
        text: `Top 3 ${category.name} — ${circle.name}`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      triggerDownload(rendered);
      setStatusNote('File PNG otomatis tersimpan ke perangkat.');
    }
  }, [rendered, canShareFiles, category.name, circle.name, triggerDownload]);

  const handleCopyImage = useCallback(async () => {
    if (!rendered || !canCopyPng) return;
    setStatusNote(null);
    try {
      const item = new ClipboardItem({ 'image/png': rendered.blob });
      await navigator.clipboard.write([item]);
      setCopiedImage(true);
      window.setTimeout(() => setCopiedImage(false), 2600);
      setStatusNote(
        mode === 'sticker'
          ? 'Stiker transparan tersalin. Buka IG Story → pilih foto/video → tekan Aa lalu Tempel.'
          : 'Gambar Story tersalin ke clipboard.'
      );
    } catch {
      triggerDownload(rendered);
      setStatusNote('Clipboard dibatasi browser — PNG otomatis diunduh.');
    }
  }, [rendered, canCopyPng, triggerDownload, mode]);

  const handleCopyLink = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
      setStatusNote('Link klasemen tersalin untuk Link Sticker IG Story.');
    } catch {
      setStatusNote('Gagal menyalin link.');
    }
  }, [shareUrl]);

  const openMobileInstagramCamera = useCallback(() => {
    window.location.href = 'instagram://story-camera';
  }, []);

  if (!isOpen) return null;

  // Determine the single cleanest primary action that truly works on this device
  const primaryAction: 'share' | 'copy' | 'download' =
    mode === 'sticker'
      ? canCopyPng
        ? 'copy'
        : canShareFiles
        ? 'share'
        : 'download'
      : canShareFiles
      ? 'share'
      : 'download';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#181816]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share Top 3 ${category.name}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border-2 border-[#193326] bg-[#FAF4E6] text-[#193326] shadow-[6px_6px_0_#C6923A] sm:rounded-2xl"
      >
        {/* Minimal Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#193326] bg-[#FFFDF7] px-5 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Instagram className="h-4 w-4 shrink-0 text-[#D6453A]" />
            <h2 className="truncate font-display text-base font-extrabold tracking-tight text-[#193326] sm:text-lg">
              Share Top 3 · {category.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#193326] bg-[#FAF4E6] text-[#193326] transition hover:bg-[#193326] hover:text-[#FAF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left: Clean Live Preview */}
          <div className="flex flex-col items-center justify-center border-b border-[#E4E4DE] bg-[#ECECE6] p-5 md:col-span-6 md:border-r md:border-b-0">
            <div
              className="relative flex aspect-[9/16] w-full max-w-[228px] items-center justify-center overflow-hidden rounded-[22px] border border-[#181816]/12 shadow-[0_20px_44px_-22px_rgba(24,24,22,0.42)] sm:max-w-[244px]"
              style={
                mode === 'sticker' && stickerBackdrop === 'checker'
                  ? stickerStyle === 'dark-float'
                    ? {
                        backgroundColor: '#E5E5DF',
                        backgroundImage:
                          'linear-gradient(45deg, #D5D5CE 25%, transparent 25%), linear-gradient(-45deg, #D5D5CE 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #D5D5CE 75%), linear-gradient(-45deg, transparent 75%, #D5D5CE 75%)',
                        backgroundSize: '18px 18px',
                        backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                      }
                    : {
                        backgroundColor: '#2A2A27',
                        backgroundImage:
                          'linear-gradient(45deg, #363632 25%, transparent 25%), linear-gradient(-45deg, #363632 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #363632 75%), linear-gradient(-45deg, transparent 75%, #363632 75%)',
                        backgroundSize: '18px 18px',
                        backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                      }
                  : { backgroundColor: '#181816' }
              }
            >
              {mode === 'sticker' && stickerBackdrop === 'photo' && (
                <>
                  {circle.coverImageUrl && (
                    <img
                      src={circle.coverImageUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full scale-105 object-cover object-center brightness-[0.52]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/50" />
                </>
              )}

              {isRendering ? (
                <Loader2 className="relative z-10 h-5 w-5 animate-spin text-[#E3C068]" />
              ) : renderError ? (
                <span className="relative z-10 px-4 text-center text-xs text-rose-200">
                  {renderError}
                </span>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Preview Top 3 ${category.name}`}
                  className={
                    mode === 'story'
                      ? 'relative z-10 h-full w-full object-contain'
                      : 'relative z-10 w-[86%] object-contain'
                  }
                />
              ) : null}
            </div>

            {mode === 'sticker' && (
              <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#D8D8D0] bg-white p-0.5">
                {(
                  [
                    { id: 'photo', label: 'Di Atas Foto' },
                    { id: 'checker', label: 'Transparan' },
                  ] as const
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setStickerBackdrop(bg.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      stickerBackdrop === bg.id
                        ? 'bg-[#181816] text-white'
                        : 'text-[#666660] hover:text-[#181816]'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Clean, Focused Controls */}
          <div className="flex flex-col justify-between gap-5 bg-[#F4F4F0] p-5 md:col-span-6 md:p-6">
            <div className="flex flex-col gap-5">
              {/* Segmented Format Switch */}
              <div>
                <span className="font-mono-label mb-2 block text-[10px] font-medium tracking-widest text-[#767670] uppercase">
                  Format
                </span>
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DFDFD8] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setMode('story')}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      mode === 'story'
                        ? 'bg-[#181816] text-white'
                        : 'text-[#5C5C57] hover:text-[#181816]'
                    }`}
                  >
                    Story Card (9:16)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('sticker')}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      mode === 'sticker'
                        ? 'bg-[#181816] text-white'
                        : 'text-[#5C5C57] hover:text-[#181816]'
                    }`}
                  >
                    Stiker Transparan
                  </button>
                </div>
              </div>

              {/* Minimal Style Swatches */}
              <div>
                <span className="font-mono-label mb-2 block text-[10px] font-medium tracking-widest text-[#767670] uppercase">
                  Tema
                </span>
                {mode === 'story' ? (
                  <div className="grid grid-cols-3 gap-2">
                    {STORY_THEMES.map((t) => {
                      const active = storyTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setStoryTheme(t.id)}
                          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#181816] bg-white text-[#181816] ring-1 ring-[#181816]'
                              : 'border-[#DFDFD8] bg-white/75 text-[#5C5C57] hover:border-[#B6B6AE]'
                          }`}
                        >
                          <span className={`h-3.5 w-3.5 shrink-0 rounded-full border ${t.swatch}`} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {STICKER_STYLES.map((s) => {
                      const active = stickerStyle === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setStickerStyle(s.id)}
                          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            active
                              ? 'border-[#181816] bg-white text-[#181816] ring-1 ring-[#181816]'
                              : 'border-[#DFDFD8] bg-white/75 text-[#5C5C57] hover:border-[#B6B6AE]'
                          }`}
                        >
                          <span className={`h-3.5 w-3.5 shrink-0 rounded-full border ${s.swatch}`} />
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Buttons — Only real, working actions for this device */}
              <div className="flex flex-col gap-2">
                {primaryAction === 'share' && (
                  <button
                    type="button"
                    disabled={!rendered || isRendering}
                    onClick={handleNativeShare}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#181816] px-5 py-3 text-sm font-semibold text-[#F6F6F2] transition hover:bg-[#2A2A26] active:scale-[0.99] disabled:opacity-50"
                  >
                    <Share2 className="h-4 w-4 text-[#E3C068]" />
                    <span>Share ke IG Story</span>
                  </button>
                )}

                {primaryAction === 'copy' && (
                  <button
                    type="button"
                    disabled={!rendered || isRendering}
                    onClick={handleCopyImage}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#181816] px-5 py-3 text-sm font-semibold text-[#F6F6F2] transition hover:bg-[#2A2A26] active:scale-[0.99] disabled:opacity-50"
                  >
                    {copiedImage ? (
                      <Check className="h-4 w-4 text-[#E3C068]" />
                    ) : (
                      <Copy className="h-4 w-4 text-[#E3C068]" />
                    )}
                    <span>
                      {copiedImage ? 'Stiker Tersalin' : 'Salin Stiker PNG'}
                    </span>
                  </button>
                )}

                {primaryAction === 'download' && (
                  <button
                    type="button"
                    disabled={!rendered || isRendering}
                    onClick={handleDownload}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#181816] px-5 py-3 text-sm font-semibold text-[#F6F6F2] transition hover:bg-[#2A2A26] active:scale-[0.99] disabled:opacity-50"
                  >
                    <Download className="h-4 w-4 text-[#E3C068]" />
                    <span>
                      {mode === 'sticker' ? 'Download Stiker PNG' : 'Download PNG (9:16)'}
                    </span>
                  </button>
                )}

                {/* Secondary Row — Zero duplicates, 100% functional */}
                <div className="grid grid-cols-2 gap-2">
                  {primaryAction !== 'download' ? (
                    <button
                      type="button"
                      disabled={!rendered || isRendering}
                      onClick={handleDownload}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#D8D8D0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PNG</span>
                    </button>
                  ) : canCopyPng ? (
                    <button
                      type="button"
                      disabled={!rendered || isRendering}
                      onClick={handleCopyImage}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-[#D8D8D0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-50"
                    >
                      {copiedImage ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedImage ? 'Tersalin' : 'Salin Gambar'}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`flex items-center justify-center gap-1.5 rounded-full border border-[#D8D8D0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] ${
                      primaryAction === 'download' && !canCopyPng ? 'col-span-2' : ''
                    }`}
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedLink ? 'Link Tersalin' : 'Salin Link'}</span>
                  </button>
                </div>

                {/* Contextual Mobile-Only IG Story shortcut when user copies a sticker */}
                {mobile && copiedImage && (
                  <button
                    type="button"
                    onClick={openMobileInstagramCamera}
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#181816] bg-white px-4 py-2 text-xs font-semibold text-[#181816] transition hover:bg-[#181816] hover:text-white"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    <span>Buka Kamera IG Story</span>
                  </button>
                )}

                {statusNote && (
                  <p className="mt-1 rounded-xl bg-white/90 px-3 py-2 text-[11px] leading-relaxed text-[#4A4A46]">
                    {statusNote}
                  </p>
                )}
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#767670]">
              {mode === 'sticker'
                ? 'PNG 100% transparan — tempel langsung di atas foto atau video IG Story.'
                : 'Format 1080×1920 siap diunggah ke IG Story bersama Link Sticker.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
