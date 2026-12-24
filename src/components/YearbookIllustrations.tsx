import type { FilmPhoto } from '../types/invitation';

/** Charming Vietnamese middle-school (cuối cấp 2) portrait illustration shown until the host uploads a real photo */
export function PolaroidDefaultIllustration({ name }: { name: string }) {
  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#e4eef9] via-[#f7e9f1] to-[#f4d7d4]">
      <svg
        viewBox="0 0 320 380"
        className="w-full h-full object-cover"
        role="img"
        aria-label={`Ảnh minh họa kỷ yếu của ${name}`}
      >
        <defs>
          <linearGradient id="skyBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D7E6F5" />
            <stop offset="55%" stopColor="#F5E5EE" />
            <stop offset="100%" stopColor="#F9DFD4" />
          </linearGradient>
          <linearGradient id="schoolWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF5E6" />
            <stop offset="100%" stopColor="#F1DBC5" />
          </linearGradient>
        </defs>
        <rect width="320" height="380" fill="url(#skyBg)" />
        {/* Soft clouds */}
        <ellipse cx="64" cy="60" rx="46" ry="18" fill="#FFFFFF" opacity="0.72" />
        <ellipse cx="260" cy="48" rx="52" ry="16" fill="#FFFFFF" opacity="0.65" />
        {/* Background school building */}
        <rect x="0" y="168" width="320" height="145" fill="url(#schoolWall)" />
        <rect x="0" y="160" width="320" height="12" fill="#D57369" />
        {/* School windows */}
        {[24, 96, 198, 260].map((x) => (
          <g key={x}>
            <rect x={x} y="192" width="38" height="48" rx="4" fill="#9BC3D9" stroke="#9B6E5C" strokeWidth="2.5" />
            <line x1={x + 19} y1="192" x2={x + 19} y2="240" stroke="#FFFFFF" strokeWidth="2" />
            <line x1={x} y1="216" x2={x + 38} y2="216" stroke="#FFFFFF" strokeWidth="2" />
          </g>
        ))}
        {/* Courtyard ground */}
        <rect x="0" y="295" width="320" height="85" fill="#EAD6DE" />
        {/* Flamboyant tree blossoms (hoa phượng đỏ) */}
        <circle cx="38" cy="118" r="46" fill="#78A86C" opacity="0.9" />
        <circle cx="290" cy="126" r="48" fill="#6F9F63" opacity="0.9" />
        <circle cx="32" cy="108" r="10" fill="#EA5A5B" />
        <circle cx="56" cy="124" r="8" fill="#F07368" />
        <circle cx="18" cy="130" r="7" fill="#EA5A5B" />
        <circle cx="282" cy="108" r="11" fill="#EA5A5B" />
        <circle cx="268" cy="134" r="8" fill="#F07368" />
        <circle cx="305" cy="132" r="9" fill="#EA5A5B" />
        {/* Background classmates soft silhouettes */}
        <g opacity="0.5">
          <circle cx="72" cy="252" r="14" fill="#8B635C" />
          <path d="M52 298C52 276 92 276 92 298V330H52V298Z" fill="#FFFFFF" />
          <circle cx="252" cy="250" r="14" fill="#5D4243" />
          <path d="M232 296C232 274 272 274 272 296V330H232V296Z" fill="#FFFFFF" />
        </g>

        {/* Main graduate character (middle school white dress / áo dài / đồng phục) */}
        {/* Long dark flowing hair */}
        <path
          d="M108 164C102 222 104 282 118 310C138 320 184 320 202 310C216 282 218 222 212 164C204 114 185 96 160 96C135 96 116 114 108 164Z"
          fill="#4A2B26"
        />
        {/* White uniform / graduation blouse */}
        <path
          d="M96 380L106 274C109 250 130 236 160 236C190 236 211 250 214 274L224 380H96Z"
          fill="#FFFFFF"
          stroke="#E4D4DF"
          strokeWidth="2"
        />
        {/* Soft sleeves */}
        <ellipse cx="105" cy="296" rx="22" ry="44" transform="rotate(10 105 296)" fill="#FFF9FC" stroke="#E4D4DF" strokeWidth="1.5" />
        <ellipse cx="215" cy="296" rx="22" ry="44" transform="rotate(-10 215 296)" fill="#FFF9FC" stroke="#E4D4DF" strokeWidth="1.5" />
        {/* Navy school ribbon / tie */}
        <path d="M142 238L160 264L178 238" fill="none" stroke="#E9D6E3" strokeWidth="4" />
        <path d="M160 250L148 272L160 266L172 272L160 250Z" fill="#B64974" />
        <circle cx="160" cy="252" r="4.5" fill="#E47DA9" />
        {/* Neck */}
        <rect x="148" y="210" width="24" height="34" rx="10" fill="#FDE1CF" />
        {/* Face */}
        <ellipse cx="160" cy="176" rx="44" ry="49" fill="#FFE7D6" />
        {/* Front bangs */}
        <path
          d="M114 166C116 124 136 106 160 106C184 106 204 124 206 166C196 146 184 136 174 135C169 149 162 154 156 154C149 154 142 146 138 134C128 142 120 154 114 166Z"
          fill="#4A2B26"
        />
        {/* Little pink bow clip */}
        <path d="M192 126L205 119L203 134L192 126Z" fill="#F48FB1" />
        <path d="M192 126L182 117L181 131L192 126Z" fill="#F48FB1" />
        <circle cx="192" cy="126" r="3.5" fill="#FFD4E5" />
        {/* Eyes */}
        <ellipse cx="143" cy="178" rx="4.8" ry="5.6" fill="#3B211E" />
        <ellipse cx="177" cy="178" rx="4.8" ry="5.6" fill="#3B211E" />
        <circle cx="141.5" cy="175.8" r="1.8" fill="#FFFFFF" />
        <circle cx="175.5" cy="175.8" r="1.8" fill="#FFFFFF" />
        {/* Soft blush */}
        <ellipse cx="132" cy="191" rx="8.5" ry="4.5" fill="#F59DBB" opacity="0.55" />
        <ellipse cx="188" cy="191" rx="8.5" ry="4.5" fill="#F59DBB" opacity="0.55" />
        {/* Smile */}
        <path d="M150 198C155 204 165 204 170 198" stroke="#A64D5A" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* Bouquet of pastel baby's breath & roses */}
        <path d="M126 332L160 368L194 332L178 308H142L126 332Z" fill="#F8D8E6" stroke="#D9A8BE" strokeWidth="2" />
        <circle cx="148" cy="316" r="9" fill="#FFFFFF" />
        <circle cx="160" cy="310" r="10" fill="#F48FB1" />
        <circle cx="172" cy="316" r="9" fill="#FFD4E5" />
        <circle cx="155" cy="324" r="6" fill="#F8E7A2" />
        <circle cx="167" cy="325" r="6" fill="#FFFFFF" />
        {/* Falling petals */}
        <ellipse cx="78" cy="170" rx="5" ry="3" transform="rotate(28 78 170)" fill="#F9B5D0" opacity="0.85" />
        <ellipse cx="236" cy="150" rx="5" ry="3" transform="rotate(-22 236 150)" fill="#F9B5D0" opacity="0.85" />
        <ellipse cx="222" cy="222" rx="4" ry="2.5" transform="rotate(15 222 222)" fill="#EA5A5B" opacity="0.65" />
      </svg>
    </div>
  );
}

/** 5 warm nostalgic Grade 9 SVG scenes for the 35mm film strip */
export function FilmFrameDefaultArt({ variant, caption }: { variant: FilmPhoto['variant']; caption: string }) {
  if (variant === 'uniform') {
    return (
      <svg viewBox="0 0 220 150" className="w-full h-full object-cover" role="img" aria-label={caption}>
        <rect width="220" height="150" fill="#FDE9F1" />
        <rect y="95" width="220" height="55" fill="#DFC3CE" />
        <rect x="20" y="34" width="180" height="65" fill="#FFF7EC" stroke="#D5A6B8" strokeWidth="2" />
        <rect x="16" y="28" width="188" height="10" fill="#CE6D68" />
        <circle cx="110" cy="68" r="17" fill="#4E2E28" />
        <ellipse cx="110" cy="72" rx="14" ry="15" fill="#FFE7D6" />
        <path d="M84 148C84 108 136 108 136 148Z" fill="#FFFFFF" stroke="#E0CED7" strokeWidth="2" />
        <path d="M110 100L103 114L110 110L117 114Z" fill="#C24D77" />
        <circle cx="105" cy="72" r="1.8" fill="#3B211E" />
        <circle cx="115" cy="72" r="1.8" fill="#3B211E" />
        <path d="M107 79C109 81.5 111 81.5 113 79" stroke="#A64D5A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (variant === 'classroom') {
    return (
      <svg viewBox="0 0 220 150" className="w-full h-full object-cover" role="img" aria-label={caption}>
        <rect width="220" height="150" fill="#E8F0E5" />
        {/* Green chalkboard */}
        <rect x="18" y="18" width="184" height="72" rx="4" fill="#355E4B" stroke="#A67653" strokeWidth="6" />
        <text x="110" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="serif">
          LỚP 9A1 · 2022–2026
        </text>
        <text x="110" y="72" textAnchor="middle" fill="#FCE2EC" fontSize="10" fontFamily="sans-serif">
          Thanh xuân có nhau
        </text>
        {/* Wooden desk */}
        <rect y="106" width="220" height="44" fill="#D5A67E" />
        <rect x="44" y="96" width="60" height="12" rx="2" fill="#FFFFFF" stroke="#C59876" strokeWidth="1.5" />
        <circle cx="152" cy="96" r="8" fill="#F48FB1" />
        <circle cx="164" cy="98" r="6" fill="#FFD1E3" />
      </svg>
    );
  }

  if (variant === 'campus') {
    return (
      <svg viewBox="0 0 220 150" className="w-full h-full object-cover" role="img" aria-label={caption}>
        <defs>
          <linearGradient id="campusSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BFE0F7" />
            <stop offset="100%" stopColor="#FBE6EE" />
          </linearGradient>
        </defs>
        <rect width="220" height="150" fill="url(#campusSky)" />
        <rect y="108" width="220" height="42" fill="#E9D6DF" />
        {/* Tree trunks */}
        <rect x="44" y="64" width="12" height="52" fill="#7C5243" />
        <rect x="160" y="62" width="12" height="54" fill="#7C5243" />
        {/* Lush green & red phượng canopy */}
        <circle cx="50" cy="48" r="38" fill="#6F9F63" />
        <circle cx="166" cy="46" r="40" fill="#78A86C" />
        {[34, 58, 44, 152, 176, 166, 184].map((cx, i) => (
          <circle key={i} cx={cx} cy={34 + (i % 3) * 14} r="7" fill={i % 2 === 0 ? '#E85654' : '#F27D6D'} />
        ))}
        {/* Sunlight */}
        <circle cx="110" cy="36" r="14" fill="#FFF7D6" opacity="0.9" />
        {/* Scattered red petals */}
        {[24, 68, 92, 134, 174, 198].map((px, i) => (
          <ellipse key={i} cx={px} cy={120 + (i % 2) * 10} rx="4" ry="2" fill="#E85654" opacity="0.7" />
        ))}
      </svg>
    );
  }

  if (variant === 'friends') {
    return (
      <svg viewBox="0 0 220 150" className="w-full h-full object-cover" role="img" aria-label={caption}>
        <rect width="220" height="150" fill="#FDE6EE" />
        {/* Decorative red festoon */}
        <path d="M0 18 Q55 44 110 18 T220 18" stroke="#E06D94" strokeWidth="2.5" fill="none" />
        <rect x="34" y="24" width="18" height="24" rx="2" fill="#EA6573" />
        <rect x="168" y="24" width="18" height="24" rx="2" fill="#F4A261" />
        {/* Three smiling friends */}
        {[
          { x: 64, hair: '#4A2B26', tie: '#5E81AC' },
          { x: 110, hair: '#5C3A2E', tie: '#D24E7B' },
          { x: 156, hair: '#3B2828', tie: '#5E81AC' },
        ].map((f, idx) => (
          <g key={idx}>
            <circle cx={f.x} cy="72" r="17" fill={f.hair} />
            <ellipse cx={f.x} cy="76" rx="14" ry="15" fill="#FFE7D6" />
            <path d={`M${f.x - 24} 150C${f.x - 24} 106 ${f.x + 24} 106 ${f.x + 24} 150Z`} fill="#FFFFFF" stroke="#E4D2DD" strokeWidth="1.5" />
            <path d={`M${f.x} 104L${f.x - 5} 118L${f.x} 114L${f.x + 5} 118Z`} fill={f.tie} />
            <circle cx={f.x - 5} cy="76" r="1.7" fill="#3B211E" />
            <circle cx={f.x + 5} cy="76" r="1.7" fill="#3B211E" />
            <path d={`M${f.x - 3} 83C${f.x - 1} 85.5 ${f.x + 1} 85.5 ${f.x + 3} 83`} stroke="#A64D5A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </g>
        ))}
      </svg>
    );
  }

  // sunset
  return (
    <svg viewBox="0 0 220 150" className="w-full h-full object-cover" role="img" aria-label={caption}>
      <defs>
        <linearGradient id="sunsetGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8C5B8B" />
          <stop offset="50%" stopColor="#EE8EA8" />
          <stop offset="100%" stopColor="#FFD8B8" />
        </linearGradient>
      </defs>
      <rect width="220" height="150" fill="url(#sunsetGrad)" />
      <circle cx="110" cy="96" r="28" fill="#FFF2C2" opacity="0.9" />
      <path d="M0 112Q55 96 110 110T220 106V150H0Z" fill="#5A2A51" />
      {/* Paper planes / birds */}
      <path d="M62 50L70 46L78 52" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M138 38L145 34L153 40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
      <text x="110" y="135" textAnchor="middle" fill="#FCE4EE" fontSize="11" fontFamily="serif" fontStyle="italic">
        Hẹn ngày gặp lại...
      </text>
    </svg>
  );
}
