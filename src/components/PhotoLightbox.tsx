import { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { FilmPhoto } from '../types/invitation';
import { FilmFrameDefaultArt } from './YearbookIllustrations';

interface PhotoLightboxProps {
  photos: FilmPhoto[];
  selectedIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function PhotoLightbox({ photos, selectedIndex, onClose, onChangeIndex }: PhotoLightboxProps) {
  useEffect(() => {
    if (selectedIndex === null) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onChangeIndex((selectedIndex! - 1 + photos.length) % photos.length);
      if (e.key === 'ArrowRight') onChangeIndex((selectedIndex! + 1) % photos.length);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIndex, photos.length, onClose, onChangeIndex]);

  if (selectedIndex === null) return null;
  const current = photos[selectedIndex];
  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b0b18]/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Xem ảnh ${current.caption}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng ảnh"
        className="fixed top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
      >
        <X className="h-6 w-6" />
      </button>

      <div className="flex w-full max-w-[680px] items-center gap-3">
        <button
          type="button"
          onClick={() => onChangeIndex((selectedIndex - 1 + photos.length) % photos.length)}
          aria-label="Ảnh trước"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer shrink-0"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <figure className="flex-1 overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 shadow-2xl">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#2a1d28]">
            {current.url ? (
              <img src={current.url} alt={current.caption} className="h-full w-full object-cover" />
            ) : (
              <FilmFrameDefaultArt variant={current.variant} caption={current.caption} />
            )}
          </div>
          <figcaption className="mt-2.5 flex items-center justify-between px-1 text-sm text-[#4a2243]">
            <span className="font-script text-xl font-semibold">{current.caption}</span>
            <span className="text-xs text-[#8a5b7f] tabular-nums">
              {selectedIndex + 1} / {photos.length}
            </span>
          </figcaption>
        </figure>

        <button
          type="button"
          onClick={() => onChangeIndex((selectedIndex + 1) % photos.length)}
          aria-label="Ảnh tiếp theo"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer shrink-0"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
