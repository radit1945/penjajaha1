import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Layers,
  Link2,
  Loader2,
  Share2,
  Smartphone,
  Sparkles,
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

type StickerPreviewBackdrop = 'photo' | 'dark' | 'checker';

const STORY_THEMES: Array<{ id: StoryTheme; label: string; swatch: string }> = [
  { id: 'paper', label: 'Editorial Paper', swatch: 'bg-[#F4F4F0] border-[#D5D5CC]' },
  { id: 'obsidian', label: 'Matte Obsidian', swatch: 'bg-[#161614] border-[#33332E]' },
  { id: 'warti', label: 'Warti Forest', swatch: 'bg-[#1D3227] border-[#E3C068]' },
];

const STICKER_STYLES: Array<{ id: StickerStyle; label: string; hint: string; swatch: string }> = [
  {
    id: 'light-float',
    label: 'Putih Mengambang',
    hint: 'Foto malam / gelap',
    swatch: 'bg-[#1C1C1A] ring-1 ring-inset ring-white/40',
  },
  {
    id: 'dark-float',
    label: 'Gelap Mengambang',
    hint: 'Foto terang / siang',
    swatch: 'bg-[#F2F2EC] border-[#CFCFC6]',
  },
  {
    id: 'glass-widget',
    label: 'Kapsul Kaca',
    hint: 'Foto ramai / penuh',
    swatch: 'bg-[#22221F]/80 border-white/30',
  },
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
  const [storyTheme, setStoryTheme] = useState<StoryTheme>('paper');
  const [stickerStyle, setStickerStyle] = useState<StickerStyle>('light-float');
  const [stickerBackdrop, setStickerBackdrop] = useState<StickerPreviewBackdrop>('photo');

  const [rendered, setRendered] = useState<RenderedShareGraphic | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
    showOpenIg?: boolean;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSticker, setCopiedSticker] = useState(false);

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

  // Automatically pick optimal preview backdrop when switching sticker contrast
  useEffect(() => {
    if (stickerStyle === 'dark-float') {
      setStickerBackdrop('checker');
    } else if (stickerBackdrop === 'checker' && stickerStyle === 'light-float') {
      setStickerBackdrop('photo');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stickerStyle]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Render high-DPI PNG whenever options or data change
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    let createdUrl = '';

    setIsRendering(true);
    setRenderError(null);
    setFeedback(null);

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
        setRenderError(err instanceof Error ? err.message : 'Gagal membuat gambar share.');
        setIsRendering(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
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

  const openInstagramStory = useCallback(() => {
    const mobile = isMobileDevice();
    if (mobile) {
      // Try native Instagram Story camera deep link first; gracefully fallback to web IG if not intercepted
      const fallbackTimer = window.setTimeout(() => {
        if (!document.hidden) {
          window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
        }
      }, 1100);

      const cancelFallback = () => {
        window.clearTimeout(fallbackTimer);
        document.removeEventListener('visibilitychange', cancelFallback);
      };
      document.addEventListener('visibilitychange', cancelFallback, { once: true });
      window.location.href = 'instagram://story-camera';
    } else {
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handleNativeShare = useCallback(async () => {
    if (!rendered) return;
    setFeedback(null);

    const file = new File([rendered.blob], rendered.filename, { type: 'image/png' });
    const shareText = `Top 3 ${category.name} — ${circle.name || 'penjajaha1'}\n${shareUrl}`;

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: `Top 3 ${category.name} · ${circle.name}`,
          text: shareText,
        });
        setFeedback({
          type: 'success',
          text: 'Menu share terbuka! Pilih Instagram Stories di daftar aplikasi.',
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Fallback when OS file-share is unavailable (e.g. desktop browser)
    triggerDownload(rendered);
    setFeedback({
      type: 'info',
      text:
        mode === 'story'
          ? 'Story Card PNG (1080×1920) sudah terunduh! Unggah langsung ke Instagram Story kamu.'
          : 'Stiker transparan PNG sudah terunduh! Buka IG Story lalu tambahkan sebagai stiker di atas fotomu.',
      showOpenIg: true,
    });
  }, [rendered, category.name, circle.name, shareUrl, canShareFiles, triggerDownload, mode]);

  const handleCopyImageToClipboard = useCallback(async () => {
    if (!rendered) return;
    setFeedback(null);

    if (!canCopyPng) {
      triggerDownload(rendered);
      setFeedback({
        type: 'info',
        text: 'Browser ini belum mendukung salin gambar langsung — file PNG transparan sudah otomatis diunduh.',
        showOpenIg: true,
      });
      return;
    }

    try {
      const item = new ClipboardItem({ 'image/png': rendered.blob });
      await navigator.clipboard.write([item]);
      setCopiedSticker(true);
      window.setTimeout(() => setCopiedSticker(false), 3000);
      setFeedback({
        type: 'success',
        text:
          mode === 'sticker'
            ? 'Stiker transparan tersalin! Buka IG Story → pilih foto/video → tekan ikon teks (Aa) lalu Tempel / Paste.'
            : 'Gambar Story Card tersalin ke clipboard! Tinggal tempel (Paste) di Instagram Story.',
        showOpenIg: true,
      });
    } catch {
      triggerDownload(rendered);
      setFeedback({
        type: 'info',
        text: 'Akses clipboard dibatasi browser — PNG sudah otomatis terunduh untuk kamu unggah ke IG Story.',
        showOpenIg: true,
      });
    }
  }, [rendered, canCopyPng, triggerDownload, mode]);

  const handleCopyCategoryLink = useCallback(async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
      setFeedback({
        type: 'success',
        text: 'Link klasemen tersalin! Tambahkan lewat stiker "Tautan / Link" di IG Story biar teman bisa langsung klik.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Gagal menyalin link. Salin manual dari address bar browser.',
      });
    }
  }, [shareUrl]);

  const handleDownloadClick = useCallback(() => {
    if (!rendered) return;
    triggerDownload(rendered);
    setFeedback({
      type: 'success',
      text:
        mode === 'sticker'
          ? 'PNG transparan tersimpan! Gunakan sebagai stiker mengambang di IG Story.'
          : 'Story Card 9:16 HD tersimpan ke galeri/perangkat.',
      showOpenIg: true,
    });
  }, [rendered, triggerDownload, mode]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#181816]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share Top 3 ${category.name} ke Instagram Story`}
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#DFDFD8] bg-[#F4F4F0] text-[#181816] shadow-2xl sm:rounded-3xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E4DE] bg-white px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#181816] text-[#E3C068]">
              <Instagram className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-mono-label text-[10px] font-medium tracking-widest text-[#767670] uppercase">
                Share Top 1–3 · Instagram Story
              </p>
              <h2 className="truncate font-display text-lg font-extrabold tracking-tight text-[#181816] sm:text-xl">
                {category.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal share"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E4DE] bg-[#F4F4F0] text-[#52524D] transition hover:border-[#181816] hover:text-[#181816]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: 2-Column on Desktop, Stacked Scrollable on Mobile */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left: Live WYSIWYG Preview Stage */}
          <div className="flex flex-col items-center justify-center border-b border-[#E4E4DE] bg-[#EAEAE4] p-4 md:col-span-6 md:border-r md:border-b-0 md:p-5">
            {/* Phone-like 9:16 Stage Container */}
            <div
              className="relative flex aspect-[9/16] w-full max-w-[238px] items-center justify-center overflow-hidden rounded-[24px] border border-[#181816]/15 shadow-[0_24px_50px_-20px_rgba(24,24,22,0.45)] sm:max-w-[252px]"
              style={
                mode === 'sticker' && stickerBackdrop === 'checker'
                  ? stickerStyle === 'dark-float'
                    ? {
                        backgroundColor: '#E5E5DF',
                        backgroundImage:
                          'linear-gradient(45deg, #D5D5CE 25%, transparent 25%), linear-gradient(-45deg, #D5D5CE 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #D5D5CE 75%), linear-gradient(-45deg, transparent 75%, #D5D5CE 75%)',
                        backgroundSize: '20px 20px',
                        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      }
                    : {
                        backgroundColor: '#2A2A27',
                        backgroundImage:
                          'linear-gradient(45deg, #373733 25%, transparent 25%), linear-gradient(-45deg, #373733 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #373733 75%), linear-gradient(-45deg, transparent 75%, #373733 75%)',
                        backgroundSize: '20px 20px',
                        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                      }
                  : mode === 'sticker' && stickerBackdrop === 'dark'
                  ? { backgroundColor: '#161614' }
                  : { backgroundColor: '#1A1A18' }
              }
            >
              {/* Simulated photo backdrop for Strava floating sticker preview */}
              {mode === 'sticker' && stickerBackdrop === 'photo' && (
                <>
                  {circle.coverImageUrl && (
                    <img
                      src={circle.coverImageUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full scale-105 object-cover object-center brightness-[0.55]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/55" />
                </>
              )}

              {/* Subtle IG Story top header simulation on Sticker mode so user sees real floating proportions */}
              {mode === 'sticker' && (
                <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between opacity-75">
                  <div className="flex items-center gap-1.5">
                    <span className="h-5 w-5 rounded-full border border-white/60 bg-black/40" />
                    <span
                      className={`font-mono-label text-[9px] font-medium ${
                        stickerBackdrop === 'checker' && stickerStyle === 'dark-float'
                          ? 'text-[#44443F]'
                          : 'text-white'
                      }`}
                    >
                      Story Kamu
                    </span>
                  </div>
                  <span
                    className={`font-mono-label rounded-full px-1.5 py-0.5 text-[8px] uppercase ${
                      stickerBackdrop === 'checker' && stickerStyle === 'dark-float'
                        ? 'bg-[#181816]/10 text-[#33332E]'
                        : 'bg-black/35 text-white/90'
                    }`}
                  >
                    PNG Transparan
                  </span>
                </div>
              )}

              {isRendering ? (
                <div className="relative z-10 flex flex-col items-center gap-2 rounded-2xl bg-black/55 px-4 py-3 text-white">
                  <Loader2 className="h-5 w-5 animate-spin text-[#E3C068]" />
                  <span className="font-mono-label text-[11px]">Menyiapkan PNG HD…</span>
                </div>
              ) : renderError ? (
                <div className="relative z-10 px-4 text-center text-xs text-rose-200">
                  {renderError}
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Preview ${mode === 'story' ? 'Story Card' : 'Stiker Mengambang'} Top 3 ${category.name}`}
                  className={
                    mode === 'story'
                      ? 'relative z-10 h-full w-full object-contain'
                      : 'relative z-10 w-[86%] object-contain transition-transform duration-300'
                  }
                />
              ) : null}
            </div>

            {/* Sticker Backdrop Preview Switcher */}
            {mode === 'sticker' ? (
              <div className="mt-3.5 flex flex-col items-center gap-1.5">
                <div className="inline-flex items-center gap-1 rounded-full border border-[#D8D8D0] bg-white p-1">
                  {(
                    [
                      { id: 'photo', label: 'Contoh Foto' },
                      { id: 'dark', label: 'Gelap' },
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
                <p className="text-center text-[11px] text-[#6E6E68]">
                  Latar di atas hanya simulasi — hasil PNG aslinya <strong>100% transparan</strong>.
                </p>
              </div>
            ) : (
              <p className="font-mono-label mt-3 text-[11px] text-[#6E6E68]">
                {rendered ? `${rendered.width} × ${rendered.height} px · Format 9:16 IG Story` : 'Format 9:16 IG Story'}
              </p>
            )}
          </div>

          {/* Right: Controls & Instagram Share Actions */}
          <div className="flex flex-col justify-between gap-5 bg-[#F4F4F0] p-5 md:col-span-6 md:p-6">
            <div className="flex flex-col gap-5">
              {/* Mode Switcher: Spotify Story Card vs Strava Floating Sticker */}
              <div>
                <label className="font-mono-label mb-2 block text-[10px] font-semibold tracking-widest text-[#767670] uppercase">
                  1. Pilih Format Share
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('story')}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                      mode === 'story'
                        ? 'border-[#181816] bg-[#181816] text-white shadow-sm'
                        : 'border-[#DFDFD8] bg-white text-[#181816] hover:border-[#B6B6AE]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Sparkles
                        className={`h-3.5 w-3.5 ${mode === 'story' ? 'text-[#E3C068]' : 'text-[#6E6E68]'}`}
                      />
                      <span className="font-display text-sm font-bold">Story Card</span>
                    </div>
                    <span
                      className={`text-[11px] leading-snug ${
                        mode === 'story' ? 'text-[#C2C2BA]' : 'text-[#70706A]'
                      }`}
                    >
                      Ala Spotify · Poster 9:16 penuh siap upload
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('sticker')}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                      mode === 'sticker'
                        ? 'border-[#181816] bg-[#181816] text-white shadow-sm'
                        : 'border-[#DFDFD8] bg-white text-[#181816] hover:border-[#B6B6AE]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Layers
                        className={`h-3.5 w-3.5 ${mode === 'sticker' ? 'text-[#E3C068]' : 'text-[#6E6E68]'}`}
                      />
                      <span className="font-display text-sm font-bold">Stiker Mengambang</span>
                    </div>
                    <span
                      className={`text-[11px] leading-snug ${
                        mode === 'sticker' ? 'text-[#C2C2BA]' : 'text-[#70706A]'
                      }`}
                    >
                      Ala Strava · Transparan tempel di atas foto/video
                    </span>
                  </button>
                </div>
              </div>

              {/* Theme / Style Picker */}
              <div>
                <label className="font-mono-label mb-2 block text-[10px] font-semibold tracking-widest text-[#767670] uppercase">
                  2. Pilih Gaya Visual
                </label>
                {mode === 'story' ? (
                  <div className="grid grid-cols-3 gap-2">
                    {STORY_THEMES.map((t) => {
                      const active = storyTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setStoryTheme(t.id)}
                          className={`flex flex-col items-center gap-2 rounded-xl border px-2.5 py-2.5 text-center transition ${
                            active
                              ? 'border-[#181816] bg-white ring-1 ring-[#181816]'
                              : 'border-[#DFDFD8] bg-white/75 hover:border-[#B6B6AE]'
                          }`}
                        >
                          <span className={`h-6 w-6 rounded-full border ${t.swatch}`} />
                          <span className="text-[11px] font-semibold text-[#181816]">
                            {t.label}
                          </span>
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
                          className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition ${
                            active
                              ? 'border-[#181816] bg-white ring-1 ring-[#181816]'
                              : 'border-[#DFDFD8] bg-white/75 hover:border-[#B6B6AE]'
                          }`}
                        >
                          <span className={`h-6 w-6 rounded-full border ${s.swatch}`} />
                          <span className="text-[11px] leading-tight font-semibold text-[#181816]">
                            {s.label}
                          </span>
                          <span className="text-[10px] leading-tight text-[#767670]">{s.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Buttons Connected to Instagram Story */}
              <div>
                <label className="font-mono-label mb-2 block text-[10px] font-semibold tracking-widest text-[#767670] uppercase">
                  3. Kirim ke Instagram Story
                </label>

                <div className="flex flex-col gap-2.5">
                  {/* Primary CTA adapts to Spotify vs Strava workflow */}
                  {mode === 'sticker' ? (
                    <button
                      type="button"
                      disabled={!rendered || isRendering}
                      onClick={handleCopyImageToClipboard}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#181816] px-4 py-3.5 text-sm font-bold text-[#F6F6F2] transition hover:bg-[#2A2A26] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {copiedSticker ? (
                        <Check className="h-4 w-4 text-[#E3C068]" />
                      ) : (
                        <Copy className="h-4 w-4 text-[#E3C068]" />
                      )}
                      {copiedSticker ? 'Stiker Tersalin! Tempel di IG Story' : 'Salin Stiker Transparan (Tempel di IG)'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!rendered || isRendering}
                      onClick={handleNativeShare}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#181816] px-4 py-3.5 text-sm font-bold text-[#F6F6F2] transition hover:bg-[#2A2A26] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {canShareFiles ? (
                        <Share2 className="h-4 w-4 text-[#E3C068]" />
                      ) : (
                        <Instagram className="h-4 w-4 text-[#E3C068]" />
                      )}
                      {canShareFiles
                        ? 'Bagikan Langsung ke IG Story'
                        : 'Simpan Story Card & Buka IG'}
                    </button>
                  )}

                  {/* Secondary Action Grid */}
                  <div className="grid grid-cols-2 gap-2">
                    {mode === 'sticker' ? (
                      canShareFiles ? (
                        <button
                          type="button"
                          disabled={!rendered || isRendering}
                          onClick={handleNativeShare}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-50"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          Share via HP
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        disabled={!rendered || isRendering}
                        onClick={handleCopyImageToClipboard}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-50"
                      >
                        {copiedSticker ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Salin Gambar
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!rendered || isRendering}
                      onClick={handleDownloadClick}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] disabled:opacity-50 ${
                        mode === 'sticker' && !canShareFiles ? 'col-span-2' : ''
                      }`}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {mode === 'sticker' ? 'Download PNG Transparan' : 'Download PNG HD'}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyCategoryLink}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      {copiedLink ? 'Link Tersalin' : 'Salin Link Stiker'}
                    </button>

                    <button
                      type="button"
                      onClick={openInstagramStory}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816]"
                    >
                      <Instagram className="h-3.5 w-3.5" />
                      Buka IG Story
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </button>
                  </div>
                </div>

                {/* Live Action Feedback Banner */}
                {feedback && (
                  <div
                    className={`mt-3 rounded-2xl border p-3 text-xs leading-relaxed ${
                      feedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : feedback.type === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-900'
                        : 'border-[#DDDCD3] bg-white text-[#44443F]'
                    }`}
                  >
                    <p>{feedback.text}</p>
                    {feedback.showOpenIg && (
                      <button
                        type="button"
                        onClick={openInstagramStory}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#181816] px-3 py-1 text-[11px] font-semibold text-[#E3C068] transition hover:bg-[#2E2E29]"
                      >
                        <Instagram className="h-3 w-3" />
                        Buka Instagram Story Sekarang
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compact How-To Guide (Spotify & Strava Flow) */}
            <div className="rounded-2xl border border-[#E4E4DE] bg-white/80 p-3.5 text-[11px] leading-relaxed text-[#5E5E58]">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#181816]">
                <Smartphone className="h-3.5 w-3.5 text-[#767670]" />
                <span>
                  {mode === 'sticker'
                    ? 'Cara tempel mengambang di IG Story (ala Strava):'
                    : 'Cara share cepat ke IG Story (ala Spotify):'}
                </span>
              </div>
              {mode === 'sticker' ? (
                <p>
                  Tekan <strong>Salin Stiker Transparan</strong> → klik <strong>Buka IG Story</strong>{' '}
                  → pilih foto/video tongkrongan → ketuk ikon <strong>Aa</strong> lalu{' '}
                  <strong>Tempel / Paste</strong> (atau di Android gunakan stiker Galeri/Foto dari hasil
                  Download PNG).
                </p>
              ) : (
                <p>
                  {canShareFiles ? (
                    <>
                      Tekan <strong>Bagikan Langsung ke IG Story</strong> lalu pilih{' '}
                      <strong>Instagram Stories</strong>.
                    </>
                  ) : (
                    <>
                      Tekan <strong>Simpan Story Card &amp; Buka IG</strong> (atau buka dari HP untuk share
                      langsung ke <strong>Instagram Stories</strong>).
                    </>
                  )}{' '}
                  Tambahkan <strong>Salin Link Stiker</strong> agar teman bisa klik langsung menuju
                  klasemen <span className="font-mono-label text-[#181816]">{category.name}</span>.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
