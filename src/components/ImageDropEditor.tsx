import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Crop,
  ImagePlus,
  Link as LinkIcon,
  Loader2,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Upload,
  X,
} from 'lucide-react';
import type { EditorialTone } from '../types';
import { MemberAvatar } from './MemberAvatar';

export interface ImageDropEditorProps {
  value: string;
  onChange: (nextUrl: string) => void;
  folder: 'avatars' | 'gallery' | 'cover';
  aspect: 'portrait' | 'wide';
  onUploadPrepared: (
    blob: Blob,
    folder: 'avatars' | 'gallery' | 'cover'
  ) => Promise<string>;
  /** Optional fallback info for portrait avatars */
  fallbackName?: string;
  fallbackTone?: EditorialTone;
  /** Optional button to restore default image (e.g. hero collage) */
  defaultUrl?: string;
  defaultLabel?: string;
  allowClear?: boolean;
  onUploadingChange?: (busy: boolean) => void;
}

type FitMode = 'cover' | 'contain';

export function ImageDropEditor({
  value,
  onChange,
  folder,
  aspect,
  onUploadPrepared,
  fallbackName = 'Foto',
  fallbackTone = 'stone',
  defaultUrl,
  defaultLabel,
  allowClear = true,
  onUploadingChange,
}: ImageDropEditorProps) {
  const [mode, setMode] = useState<'upload' | 'url'>(() =>
    value.startsWith('http') && !value.includes('/storage/v1/object/public/')
      ? 'url'
      : 'upload'
  );
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Cropper source (either Object URL from dropped/picked File, or existing URL)
  const [cropSource, setCropSource] = useState<{
    src: string;
    isObjectUrl: boolean;
  } | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const setBusy = useCallback(
    (busy: boolean) => {
      setUploading(busy);
      onUploadingChange?.(busy);
    },
    [onUploadingChange]
  );

  const openFileInCropper = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, WebP).');
      return;
    }
    setError('');
    const objUrl = URL.createObjectURL(file);
    setCropSource({ src: objUrl, isObjectUrl: true });
  }, []);

  const closeCropper = useCallback(() => {
    setCropSource((prev) => {
      if (prev?.isObjectUrl) URL.revokeObjectURL(prev.src);
      return null;
    });
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) openFileInCropper(file);
    e.target.value = '';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDraggingOver(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setMode('upload');
      openFileInCropper(file);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          openFileInCropper(file);
          break;
        }
      }
    }
  };

  const handleConfirmCrop = async (blob: Blob) => {
    try {
      setBusy(true);
      setError('');
      const uploadedUrl = await onUploadPrepared(blob, folder);
      onChange(uploadedUrl);
      closeCropper();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengupload foto.');
    } finally {
      setBusy(false);
    }
  };

  const openExistingInCropper = () => {
    if (!value) return;
    setError('');
    setCropSource({ src: value, isObjectUrl: false });
  };

  const isPortrait = aspect === 'portrait';

  return (
    <>
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onPaste={handlePaste}
        className={`relative rounded-2xl border p-3.5 transition-colors ${
          isDraggingOver
            ? 'border-[#181816] bg-[#EFEFE9] ring-2 ring-[#181816]/15'
            : 'border-[#E4E4DE] bg-white'
        }`}
      >
        {/* Drag overlay */}
        {isDraggingOver && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#181816]/80 text-white backdrop-blur-[2px]">
            <Upload className="h-6 w-6" />
            <span className="font-display text-sm font-bold">Lepas foto di sini</span>
            <span className="text-[11px] text-white/75">
              Otomatis buka editor posisi &amp; ukuran
            </span>
          </div>
        )}

        <div
          className={`flex gap-3.5 ${
            isPortrait ? 'flex-col items-center sm:flex-row' : 'flex-col'
          }`}
        >
          {/* Preview Frame */}
          {isPortrait ? (
            <div className="relative shrink-0">
              <MemberAvatar
                src={value}
                name={fallbackName}
                tone={fallbackTone}
                className="aspect-[4/4.4] w-24"
                roundedClassName="rounded-xl"
              />
            </div>
          ) : (
            <div className="aspect-[16/9] max-h-44 w-full overflow-hidden rounded-xl border border-[#ECECE6] bg-[#EAEAE4]">
              {value ? (
                <img
                  src={value}
                  alt="Preview foto"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-xs text-[#8A8A83]">
                  <Upload className="h-5 w-5 opacity-60" />
                  <span>Tarik foto dari folder ke sini</span>
                </div>
              )}
            </div>
          )}

          {/* Controls */}
          <div className="flex w-full flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex w-fit items-center gap-1 rounded-full bg-[#F1F1EC] p-1">
                <button
                  type="button"
                  onClick={() => setMode('upload')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mode === 'upload'
                      ? 'bg-[#181816] text-white'
                      : 'text-[#666660] hover:text-[#181816]'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Drag / Upload
                </button>
                <button
                  type="button"
                  onClick={() => setMode('url')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mode === 'url'
                      ? 'bg-[#181816] text-white'
                      : 'text-[#666660] hover:text-[#181816]'
                  }`}
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  URL
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {value && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={openExistingInCropper}
                    title="Geser posisi, zoom, atau putar foto agar pas dengan ukuran frame"
                    className="inline-flex items-center gap-1 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-1 text-[11px] font-semibold text-[#181816] transition hover:border-[#181816]"
                  >
                    <Crop className="h-3 w-3" />
                    Atur / Crop
                  </button>
                )}
                {defaultUrl && (
                  <button
                    type="button"
                    onClick={() => onChange(defaultUrl)}
                    className="rounded-full border border-[#DFDFD8] bg-white px-3 py-1 text-[11px] font-semibold text-[#52524D] hover:border-[#181816]"
                  >
                    {defaultLabel || 'Default'}
                  </button>
                )}
                {allowClear && value && (
                  <button
                    type="button"
                    onClick={() => onChange('')}
                    className="rounded-full border border-[#E4E4DE] px-2.5 py-1 text-[11px] font-semibold text-[#7A7A73] hover:border-[#B43C32] hover:text-[#B43C32]"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>

            {mode === 'upload' ? (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#B6B6AE] bg-[#FAF9F6] px-3 py-2.5 text-xs font-semibold text-[#181816] transition hover:border-[#181816] hover:bg-[#F3F3EE] disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#52524D]" />
                  )}
                  <span>
                    {uploading
                      ? 'Mengupload foto...'
                      : 'Tarik foto dari folder ke sini atau klik untuk pilih'}
                  </span>
                </button>
              </div>
            ) : (
              <input
                type="url"
                value={value.startsWith('data:') ? '' : value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="https://contoh.com/foto.jpg"
                className="w-full rounded-xl border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#181816] focus:border-[#181816] focus:bg-white focus:outline-none"
              />
            )}

            {error && <p className="text-xs font-medium text-[#B43C32]">{error}</p>}
          </div>
        </div>
      </div>

      {/* Interactive Crop & Resize Modal */}
      <AnimatePresence>
        {cropSource && (
          <ImageCropModal
            src={cropSource.src}
            aspect={aspect}
            uploading={uploading}
            onCancel={closeCropper}
            onConfirm={handleConfirmCrop}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* INTERACTIVE CROP & RESIZE MODAL                                            */
/* -------------------------------------------------------------------------- */
interface ImageCropModalProps {
  src: string;
  aspect: 'portrait' | 'wide';
  uploading: boolean;
  onCancel: () => void;
  onConfirm: (blob: Blob) => Promise<void>;
}

function ImageCropModal({
  src,
  aspect,
  uploading,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const aspectRatio = aspect === 'portrait' ? 4 / 4.4 : 16 / 9;
  const outputWidth = aspect === 'portrait' ? 640 : 1280;
  const outputHeight = Math.round(outputWidth / aspectRatio);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 320, h: 200 });

  const [fitMode, setFitMode] = useState<FitMode>('cover');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [exportError, setExportError] = useState('');

  const panStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Measure preview viewport accurately
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load image dimensions (with crossOrigin for Supabase/remote URLs)
  useEffect(() => {
    setLoadFailed(false);
    setImgSize(null);
    const img = new Image();
    if (!src.startsWith('blob:') && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imgRef.current = img;
      setImgSize({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      setLoadFailed(true);
    };
    img.src = src;
  }, [src]);

  // Effective dimensions after rotation
  const effW = imgSize ? (rotation % 180 === 0 ? imgSize.w : imgSize.h) : 1;
  const effH = imgSize ? (rotation % 180 === 0 ? imgSize.h : imgSize.w) : 1;

  const baseScale = imgSize
    ? fitMode === 'cover'
      ? Math.max(frameSize.w / effW, frameSize.h / effH)
      : Math.min(frameSize.w / effW, frameSize.h / effH)
    : 1;

  const renderedEffW = effW * baseScale * zoom;
  const renderedEffH = effH * baseScale * zoom;

  const clampOffset = useCallback(
    (x: number, y: number, nextZoom = zoom, nextFit = fitMode, nextRot = rotation) => {
      if (!imgSize) return { x: 0, y: 0 };
      const ew = nextRot % 180 === 0 ? imgSize.w : imgSize.h;
      const eh = nextRot % 180 === 0 ? imgSize.h : imgSize.w;
      const bs =
        nextFit === 'cover'
          ? Math.max(frameSize.w / ew, frameSize.h / eh)
          : Math.min(frameSize.w / ew, frameSize.h / eh);
      const rw = ew * bs * nextZoom;
      const rh = eh * bs * nextZoom;

      if (nextFit === 'cover') {
        const maxX = Math.max(0, (rw - frameSize.w) / 2);
        const maxY = Math.max(0, (rh - frameSize.h) / 2);
        return {
          x: Math.max(-maxX, Math.min(maxX, x)),
          y: Math.max(-maxY, Math.min(maxY, y)),
        };
      }
      // Contain mode: allow generous positioning within frame
      const maxX = Math.max(frameSize.w * 0.45, Math.abs(rw - frameSize.w) / 2);
      const maxY = Math.max(frameSize.h * 0.45, Math.abs(rh - frameSize.h) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [imgSize, frameSize.w, frameSize.h, zoom, fitMode, rotation]
  );

  // Re-clamp when frame/zoom/fit/rotation changes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y));
  }, [clampOffset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imgSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = panStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    setOffset(clampOffset(start.origX + dx, start.origY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panStartRef.current?.pointerId === e.pointerId) {
      panStartRef.current = null;
      setIsPanning(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => {
      const next = Math.max(1, Math.min(3, Number((z + delta).toFixed(2))));
      setOffset((prev) => clampOffset(prev.x, prev.y, next));
      return next;
    });
  };

  const handleRotate = () => {
    const nextRot = ((rotation + 90) % 360) as 0 | 90 | 180 | 270;
    setRotation(nextRot);
    setOffset({ x: 0, y: 0 });
  };

  const handleReset = () => {
    setFitMode('cover');
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !imgSize) return;
    setExportError('');

    try {
      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas tidak tersedia di browser.');

      // Warm editorial backdrop (visible in 'contain' mode)
      ctx.fillStyle = '#EAEAE4';
      ctx.fillRect(0, 0, outputWidth, outputHeight);

      const ratio = outputWidth / Math.max(frameSize.w, 1);
      const drawScale = baseScale * zoom * ratio;
      const drawW = imgSize.w * drawScale;
      const drawH = imgSize.h * drawScale;

      ctx.save();
      ctx.translate(
        outputWidth / 2 + offset.x * ratio,
        outputHeight / 2 + offset.y * ratio
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error('Gagal mengekspor gambar.'));
          },
          'image/webp',
          0.88
        );
      });

      await onConfirm(blob);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Foto dari URL luar diblokir CORS. Silakan download lalu drag dari folder.'
      );
    }
  };

  const unrotatedDrawW = imgSize ? imgSize.w * baseScale * zoom : 0;
  const unrotatedDrawH = imgSize ? imgSize.h * baseScale * zoom : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141412]/70 p-4 backdrop-blur-xs"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E4E4DE] bg-[#F8F8F5] p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#181816] sm:text-xl">
              Sesuaikan Posisi &amp; Ukuran Foto
            </h3>
            <p className="text-xs text-[#6E6E68]">
              Geser foto di dalam bingkai ({aspect === 'portrait' ? 'Portrait Kartu Warga' : 'Landscape 16:9'}) lalu atur zoom.
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            aria-label="Tutup editor foto"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E4E4DE] bg-white text-[#52524D] hover:border-[#181816]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Viewport Frame */}
        <div className="flex justify-center rounded-2xl border border-[#E4E4DE] bg-[#ECECE6] p-3 sm:p-4">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            style={{
              aspectRatio: aspect === 'portrait' ? '4 / 4.4' : '16 / 9',
            }}
            className={`relative w-full overflow-hidden rounded-xl bg-[#EAEAE4] ring-2 ring-[#181816] select-none touch-none ${
              aspect === 'portrait' ? 'max-w-[260px]' : 'max-w-full'
            } ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            {loadFailed ? (
              <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-[#B43C32]">
                Gambar gagal dimuat untuk diedit. Coba drag file langsung dari folder.
              </div>
            ) : !imgSize ? (
              <div className="flex h-full w-full items-center justify-center text-xs text-[#7A7A73]">
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                Memuat foto...
              </div>
            ) : (
              <img
                src={src}
                alt="Area crop"
                draggable={false}
                style={{
                  width: `${unrotatedDrawW}px`,
                  height: `${unrotatedDrawH}px`,
                  left: '50%',
                  top: '50%',
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg)`,
                }}
                className="pointer-events-none absolute max-w-none"
              />
            )}

            {/* Subtle rule-of-thirds guide grid */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                isPanning ? 'opacity-70' : 'opacity-25'
              }`}
            >
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/80 shadow-[0_0_2px_rgba(0,0,0,0.4)]" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/80 shadow-[0_0_2px_rgba(0,0,0,0.4)]" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/80 shadow-[0_0_2px_rgba(0,0,0,0.4)]" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/80 shadow-[0_0_2px_rgba(0,0,0,0.4)]" />
            </div>

            {/* Subtle dimension hint badge */}
            {imgSize && (
              <span className="font-mono-label pointer-events-none absolute right-2 bottom-2 rounded-full bg-[#181816]/75 px-2 py-0.5 text-[9px] text-[#F4F4F0]">
                {Math.round(renderedEffW)}×{Math.round(renderedEffH)} · {zoom.toFixed(1)}×
              </span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#E4E4DE] bg-white p-3.5">
          {/* Zoom Slider */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              aria-label="Perkecil"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DFDFD8] text-[#52524D] hover:border-[#181816] hover:text-[#181816]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#181816]"
            />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              aria-label="Perbesar"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DFDFD8] text-[#52524D] hover:border-[#181816] hover:text-[#181816]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <span className="font-mono-label w-10 text-right text-[11px] font-semibold text-[#52524D]">
              {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Fit Mode + Rotate + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0EA] pt-2.5">
            <div className="flex items-center gap-1 rounded-full bg-[#F1F1EC] p-1">
              <button
                type="button"
                onClick={() => {
                  setFitMode('cover');
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  fitMode === 'cover'
                    ? 'bg-[#181816] text-white'
                    : 'text-[#666660] hover:text-[#181816]'
                }`}
              >
                <Maximize className="h-3 w-3" />
                Penuhi Frame
              </button>
              <button
                type="button"
                onClick={() => {
                  setFitMode('contain');
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  fitMode === 'contain'
                    ? 'bg-[#181816] text-white'
                    : 'text-[#666660] hover:text-[#181816]'
                }`}
              >
                <Minimize className="h-3 w-3" />
                Pas Utuh
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex items-center gap-1 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-1 text-[11px] font-semibold text-[#181816] hover:border-[#181816]"
              >
                <RotateCw className="h-3 w-3" />
                Putar
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full border border-[#DFDFD8] bg-[#FAF9F6] px-3 py-1 text-[11px] font-semibold text-[#666660] hover:border-[#181816] hover:text-[#181816]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {exportError && (
          <p className="mt-2.5 text-xs font-medium text-[#B43C32]">{exportError}</p>
        )}

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="flex-1 rounded-full border border-[#DFDFD8] bg-white py-2.5 text-sm font-semibold text-[#52524D] hover:border-[#181816] disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={uploading || !imgSize || loadFailed}
            onClick={() => void handleApply()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#181816] py-2.5 text-sm font-semibold text-white hover:bg-[#2E2E2B] disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {uploading ? 'Mengupload...' : 'Terapkan & Upload'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
