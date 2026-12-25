import type { FilmPhoto } from '../types/invitation';
import cr7PolaroidHero from '../assets/images/cr7_polaroid_hero_1798177857804.jpg';
import cr7Bicycle from '../assets/images/cr7_film_bicycle_1798177857152.jpg';
import cr7Celebration from '../assets/images/cr7_film_celebration_1798177858340.jpg';
import cr7Trophy from '../assets/images/cr7_film_trophy_1798177857967.jpg';
import cr7Freekick from '../assets/images/cr7_film_freekick_1798177857245.jpg';
import cr7Boots from '../assets/images/cr7_film_boots_1798177858828.jpg';

const FILM_ART_BY_VARIANT: Record<FilmPhoto['variant'], string> = {
  uniform: cr7Bicycle,
  classroom: cr7Celebration,
  campus: cr7Trophy,
  friends: cr7Freekick,
  sunset: cr7Boots,
};

/** Default Cristiano Ronaldo (CR7) editorial portrait shown until the host uploads a custom photo */
export function PolaroidDefaultIllustration({ name }: { name: string }) {
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#f6e8f1]">
      <img
        src={cr7PolaroidHero}
        alt={`Hình minh họa Cristiano Ronaldo số 7 (${name})`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-top scale-[1.11]"
      />
    </div>
  );
}

/** 5 Cristiano Ronaldo moments for the 35mm film strip */
export function FilmFrameDefaultArt({ variant, caption }: { variant: FilmPhoto['variant']; caption: string }) {
  const src = FILM_ART_BY_VARIANT[variant] || cr7Boots;
  return (
    <img
      src={src}
      alt={caption}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
    />
  );
}
