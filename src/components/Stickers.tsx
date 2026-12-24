import React from 'react';

interface StickerProps {
  className?: string;
  style?: React.CSSProperties;
}

/** Chubby white ghost wearing dark sunglasses waving — matches top-right of the reference video */
export function GhostSunglassesSticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {/* Cute waving arms */}
      <path
        d="M27 65C15 62 12 52 18 47C23 43 29 48 33 54"
        fill="#FFFFFF"
        stroke="#221720"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M93 64C106 60 109 49 102 45C96 42 91 48 88 53"
        fill="#FFFFFF"
        stroke="#221720"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Chubby ghost body */}
      <path
        d="M28 92C23 76 24 44 35 28C45 14 75 14 85 28C96 44 97 76 92 92C90 98 84 96 80 91C76 97 68 97 64 91C60 97 51 97 47 91C43 97 32 99 28 92Z"
        fill="#FFFFFF"
        stroke="#221720"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Soft rosy cheeks */}
      <ellipse cx="42" cy="56" rx="5.5" ry="3.2" fill="#F8AFCB" opacity="0.7" />
      <ellipse cx="78" cy="56" rx="5.5" ry="3.2" fill="#F8AFCB" opacity="0.7" />
      {/* Cool dark sunglasses */}
      <path
        d="M34 40H86L83 50C81.8 54 77 56 71 55C65 54 62.5 50 60 46.5C57.5 50 55 54 49 55C43 56 38.2 54 37 50L34 40Z"
        fill="#1F191E"
        stroke="#1F191E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Glasses glare */}
      <path d="M41 43L46 43L43 49L39 49L41 43Z" fill="#FFFFFF" opacity="0.72" />
      <path d="M68 43L73 43L70 49L66 49L68 43Z" fill="#FFFFFF" opacity="0.72" />
      {/* Happy tiny smile */}
      <path
        d="M55 61C57.5 64 62.5 64 65 61"
        stroke="#221720"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Tiny sparkle next to ghost */}
      <path
        d="M96 24L98.5 18L101 24L107 26.5L101 29L98.5 35L96 29L90 26.5L96 24Z"
        fill="#FBE4EE"
        stroke="#221720"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Cute little ghost with pink bow & lollipop drifting gently near the date */
export function GhostBowSticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 110 110"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {/* Stick for lollipop */}
      <line x1="82" y1="62" x2="94" y2="86" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      <line x1="82" y1="62" x2="94" y2="86" stroke="#5A2A51" strokeWidth="2.2" strokeLinecap="round" />
      {/* Lollipop head */}
      <circle cx="79" cy="57" r="10" fill="#F9B5D0" stroke="#5A2A51" strokeWidth="2.2" />
      <path d="M75 57C75 54 78 52 80 54C82 56 80 61 76 60" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      {/* Ghost body tilted */}
      <path
        d="M27 78C23 64 25 36 37 25C49 14 70 20 75 37C80 54 81 74 75 84C72 88 67 84 63 80C59 86 52 85 48 80C44 85 37 86 34 80C31 85 28 82 27 78Z"
        fill="#FFFFFF"
        stroke="#4D2A46"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Cute eyes */}
      <circle cx="44" cy="48" r="2.6" fill="#3B1D35" />
      <circle cx="59" cy="47" r="2.6" fill="#3B1D35" />
      {/* Blush */}
      <ellipse cx="38" cy="53" rx="4" ry="2.2" fill="#F7A7C5" opacity="0.8" />
      <ellipse cx="64" cy="52" rx="4" ry="2.2" fill="#F7A7C5" opacity="0.8" />
      {/* Smile */}
      <path d="M49 53C51 55.5 54 55.5 56 53" stroke="#3B1D35" strokeWidth="2" strokeLinecap="round" />
      {/* Pink hair bow */}
      <path d="M40 24L31 19L33 29L40 24Z" fill="#F48FB1" stroke="#4D2A46" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M42 24L50 18L49 28L42 24Z" fill="#F48FB1" stroke="#4D2A46" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="41" cy="24" r="3" fill="#FFD1E3" stroke="#4D2A46" strokeWidth="1.6" />
    </svg>
  );
}

/** Pastel pink swirl lollipop sticker */
export function LollipopSticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 80 120"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <rect x="37" y="64" width="6" height="48" rx="3" fill="#FFFFFF" stroke="#4B2544" strokeWidth="2.4" />
      <circle cx="40" cy="40" r="27" fill="#FAD1E2" stroke="#4B2544" strokeWidth="2.6" />
      <path
        d="M40 40C40 35 45 33 48 37C52 42 48 51 39 51C28 51 23 41 26 30C30 19 45 16 54 24C61 30 62 42 57 50"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M40 40C40 35 45 33 48 37C52 42 48 51 39 51C28 51 23 41 26 30C30 19 45 16 54 24"
        stroke="#E47DA9"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Cute strawberry cream popsicle sticker */
export function PopsicleSticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 80 124"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <rect x="33" y="80" width="14" height="36" rx="7" fill="#F2D2B6" stroke="#532B4A" strokeWidth="2.5" />
      <path
        d="M17 37C17 20 27 10 40 10C53 10 63 20 63 37V75C63 80 59 84 54 84H26C21 84 17 80 17 75V37Z"
        fill="#FFD4E5"
        stroke="#532B4A"
        strokeWidth="2.6"
      />
      <path
        d="M18 46C24 41 31 50 39 45C46 41 53 50 62 45V75C62 79 58 82.5 54 82.5H26C22 82.5 18 79 18 75V46Z"
        fill="#C9E9FA"
        opacity="0.88"
      />
      <rect x="27" y="24" width="6" height="44" rx="3" fill="#FFFFFF" opacity="0.55" />
      <circle cx="33" cy="60" r="2.2" fill="#532B4A" />
      <circle cx="47" cy="60" r="2.2" fill="#532B4A" />
      <path d="M37 65C38.5 67 41.5 67 43 65" stroke="#532B4A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Cute candy cane sticker */
export function CandyCaneSticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 64 90"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path
        d="M42 78V31C42 20 35 13 26 13C17 13 11 20 11 29"
        stroke="#4B2544"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M42 78V31C42 20 35 13 26 13C17 13 11 20 11 29"
        stroke="#FFFFFF"
        strokeWidth="10.5"
        strokeLinecap="round"
      />
      <path
        d="M42 78V31C42 20 35 13 26 13C17 13 11 20 11 29"
        stroke="#F58CB5"
        strokeWidth="10.5"
        strokeDasharray="7 9"
        strokeLinecap="butt"
      />
    </svg>
  );
}

/** Wrapped pastel candy doodle */
export function WrappedCandySticker({ className = '', style }: StickerProps) {
  return (
    <svg
      viewBox="0 0 80 50"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path d="M22 25L7 13L10 25L7 37L22 25Z" fill="#FAD1E2" stroke="#4D2545" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M58 25L73 13L70 25L73 37L58 25Z" fill="#FAD1E2" stroke="#4D2545" strokeWidth="2.2" strokeLinejoin="round" />
      <ellipse cx="40" cy="25" rx="19" ry="13" fill="#FFABC9" stroke="#4D2545" strokeWidth="2.4" />
      <path d="M31 15C33 21 33 29 31 35" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M44 13C46 20 46 30 44 37" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Twinkling outlined star doodle */
export function StarDoodle({ className = '', style }: StickerProps) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M20 4L24.5 14.5L36 15.8L27.2 23.5L29.7 35L20 28.8L10.3 35L12.8 23.5L4 15.8L15.5 14.5L20 4Z"
        fill="#FFFFFF"
        fillOpacity="0.6"
        stroke="#4D2446"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Soft layered pastel heart */
export function HeartSticker({ className = '', style, color = '#F07DA8' }: StickerProps & { color?: string }) {
  return (
    <svg viewBox="0 0 48 44" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M24 40C24 40 6 28.5 6 15.5C6 9.6 10.6 5 16.3 5C19.8 5 22.8 6.8 24 9.5C25.2 6.8 28.2 5 31.7 5C37.4 5 42 9.6 42 15.5C42 28.5 24 40 24 40Z"
        fill={color}
      />
      <path
        d="M13 15C13 12 15.3 9.8 18.2 9.8"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** Hand-drawn telephone doodle beside the graduation quote */
export function QuotePhoneDoodle({ className = '' }: StickerProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className={className}>
      <path
        d="M19 10C15 11 11 15 11 21C11 33 23 45 35 45C41 45 45 41 46 37L38 32L34 36C28.5 34.5 21.5 27.5 20 22L24 18L19 10Z"
        fill="#FCE4EE"
        stroke="#5A2A51"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M32 10C39 10 46 17 46 24" stroke="#E47DA9" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 16C36 16 40 20 40 24" stroke="#E47DA9" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Cute pastel icon next to the bottom Call button */
export function CallButtonSticker({ className = '' }: StickerProps) {
  return (
    <svg viewBox="0 0 68 68" fill="none" aria-hidden="true" className={className}>
      <circle cx="34" cy="34" r="30" fill="#E8F6EE" stroke="#FFFFFF" strokeWidth="3" />
      <path
        d="M24 19C20.5 20 17 24 17 29.5C17 40 28 51 38.5 51C44 51 48 47.5 49 44L41.5 39L37.5 43C32 41 26 35 24.5 29.5L28.5 25.5L24 19Z"
        fill="#F48FB1"
        stroke="#502648"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M38 19C44 20 48 24 49 30" stroke="#4F9D79" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M37 25C40.5 25.5 42.5 27.5 43 31" stroke="#4F9D79" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Adorable waving chibi student illustration anchored at the bottom-right corner */
export function ChibiGirlSticker({ className = '' }: StickerProps) {
  return (
    <svg viewBox="0 0 150 170" fill="none" aria-hidden="true" className={className}>
      {/* Soft shadow */}
      <ellipse cx="75" cy="158" rx="44" ry="8" fill="#5A2A51" opacity="0.12" />
      {/* Back long brown hair */}
      <path
        d="M36 62C30 92 31 118 40 129C54 134 96 134 110 129C119 118 120 92 114 62C109 30 94 18 75 18C56 18 41 30 36 62Z"
        fill="#7C4D3A"
        stroke="#43231C"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Cute pastel green dress / uniform */}
      <path
        d="M52 106L42 146H108L98 106H52Z"
        fill="#BFE3B4"
        stroke="#43231C"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* White sailor collar */}
      <path d="M55 106L75 122L95 106H55Z" fill="#FFFFFF" stroke="#43231C" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Pink ribbon bow */}
      <path d="M75 118L65 113L67 123L75 118Z" fill="#F48FB1" stroke="#43231C" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M75 118L85 113L83 123L75 118Z" fill="#F48FB1" stroke="#43231C" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="75" cy="118" r="2.8" fill="#FFD1E3" stroke="#43231C" strokeWidth="1.5" />
      {/* Waving left arm */}
      <path
        d="M46 112C33 108 26 95 28 84C29 79 37 78 39 84C40 90 45 96 52 99"
        fill="#FFE6D5"
        stroke="#43231C"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right arm resting */}
      <path
        d="M104 112C112 117 116 127 113 134C111 138 105 137 103 132"
        fill="#FFE6D5"
        stroke="#43231C"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Little legs & loafers */}
      <rect x="60" y="144" width="11" height="12" rx="4" fill="#FFE6D5" stroke="#43231C" strokeWidth="2.4" />
      <rect x="79" y="144" width="11" height="12" rx="4" fill="#FFE6D5" stroke="#43231C" strokeWidth="2.4" />
      <ellipse cx="65" cy="156" rx="9" ry="5" fill="#703E4E" stroke="#43231C" strokeWidth="2.2" />
      <ellipse cx="85" cy="156" rx="9" ry="5" fill="#703E4E" stroke="#43231C" strokeWidth="2.2" />
      {/* Head */}
      <ellipse cx="75" cy="68" rx="34" ry="30" fill="#FFE8D8" stroke="#43231C" strokeWidth="3" />
      {/* Cute bangs */}
      <path
        d="M41 64C43 41 57 29 75 29C93 29 107 41 109 64C103 55 96 47 89 45C84 54 78 58 75 58C71 58 66 53 62 45C55 48 48 56 41 64Z"
        fill="#7C4D3A"
        stroke="#43231C"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Hair clips */}
      <rect x="49" y="42" width="11" height="4.5" rx="2.2" transform="rotate(-18 49 42)" fill="#F9B5D0" stroke="#43231C" strokeWidth="1.6" />
      <rect x="92" y="38" width="11" height="4.5" rx="2.2" transform="rotate(18 92 38)" fill="#FBE69A" stroke="#43231C" strokeWidth="1.6" />
      {/* Sparkling eyes */}
      <ellipse cx="61" cy="70" rx="4.5" ry="5.5" fill="#3D1F18" />
      <ellipse cx="89" cy="70" rx="4.5" ry="5.5" fill="#3D1F18" />
      <circle cx="59.5" cy="67.5" r="1.8" fill="#FFFFFF" />
      <circle cx="87.5" cy="67.5" r="1.8" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <ellipse cx="52" cy="79" rx="6.5" ry="3.5" fill="#F8A8C6" opacity="0.72" />
      <ellipse cx="98" cy="79" rx="6.5" ry="3.5" fill="#F8A8C6" opacity="0.72" />
      {/* Sweet smile */}
      <path d="M69 81C72 86 78 86 81 81" stroke="#6E3333" strokeWidth="2.6" strokeLinecap="round" />
      {/* Floating mini heart next to waving hand */}
      <path
        d="M22 65C22 65 13 59 13 53C13 50 15.5 48 18 48C19.8 48 21.3 49 22 50.6C22.7 49 24.2 48 26 48C28.5 48 31 50 31 53C31 59 22 65 22 65Z"
        fill="#F07DA8"
      />
    </svg>
  );
}
