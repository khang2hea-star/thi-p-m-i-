import type { FilmPhoto } from '../types/invitation';
import { FilmFrameDefaultArt } from './YearbookIllustrations';

interface FilmStripProps {
  photos: FilmPhoto[];
  onSelectPhoto: (index: number) => void;
}

export function FilmStrip({ photos, onSelectPhoto }: FilmStripProps) {
  return (
    <div className="relative w-full py-10 overflow-hidden select-none" aria-label="Cuộn phim kỷ niệm">
      <div
        className="film-strip-body relative -mx-10 px-8 py-3.5 sm:py-4 transform -rotate-[5.5deg]"
        data-testid="film-strip"
      >
        {/* Top sprocket holes */}
        <div className="sprocket-row w-full mb-2.5" aria-hidden="true" />

        {/* Photo frames */}
        <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5 items-stretch">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onSelectPhoto(index)}
              aria-label={`Xem ảnh kỷ niệm: ${photo.caption}`}
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-[3px] bg-[#2a1d28] border border-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f9b5d0] transition-transform duration-200 hover:scale-[1.04] cursor-pointer"
            >
              {photo.url ? (
                <img
                  src={photo.url}
                  alt={photo.caption}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <FilmFrameDefaultArt variant={photo.variant} caption={photo.caption} />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-1.5 py-1 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
                <p className="text-[10px] sm:text-[11px] text-white font-medium truncate text-center">
                  {photo.caption}
                </p>
              </div>
            </button>
          ))}
        </div>

        {/* Bottom sprocket holes */}
        <div className="sprocket-row w-full mt-2.5" aria-hidden="true" />
      </div>
    </div>
  );
}
