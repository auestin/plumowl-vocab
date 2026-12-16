import React from 'react';

export type OwlMood = 'idle' | 'happy' | 'celebrate' | 'encourage' | 'thinking';

interface PurpleOwlProps {
  mood?: OwlMood;
  size?: number;
  className?: string;
  speech?: string;
}

export const PurpleOwl: React.FC<PurpleOwlProps> = ({
  mood = 'idle',
  size = 96,
  className = '',
  speech,
}) => {
  const isCelebrating = mood === 'celebrate' || mood === 'happy';
  const isEncouraging = mood === 'encourage';
  const isThinking = mood === 'thinking';

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`relative shrink-0 ${
          mood === 'celebrate'
            ? 'animate-bounce'
            : mood === 'idle'
            ? 'animate-float'
            : mood === 'encourage'
            ? 'animate-wiggle'
            : ''
        }`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md">
          <defs>
            <linearGradient id="owlBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#B86BFF" />
              <stop offset="100%" stopColor="#7E22CE" />
            </linearGradient>
            <linearGradient id="owlBellyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FAF5FF" />
              <stop offset="100%" stopColor="#E9D5FF" />
            </linearGradient>
          </defs>

          {/* Celebration sparkles */}
          {mood === 'celebrate' && (
            <g>
              <path d="M24 38 L28 28 L32 38 L42 42 L32 46 L28 56 L24 46 L14 42 Z" fill="#FFC800" />
              <path d="M172 30 L175 22 L178 30 L186 33 L178 36 L175 44 L172 36 L164 33 Z" fill="#58CC02" />
              <circle cx="170" cy="64" r="4" fill="#1CB0F6" />
              <circle cx="30" cy="70" r="3.5" fill="#F472B6" />
            </g>
          )}

          {/* Ear tufts */}
          <path d="M46 62 L30 22 L76 46 Z" fill="#6B21A8" />
          <path d="M154 62 L170 22 L124 46 Z" fill="#6B21A8" />
          <path d="M48 58 L39 32 L70 48 Z" fill="#D8B4FE" />
          <path d="M152 58 L161 32 L130 48 Z" fill="#D8B4FE" />

          {/* Left & Right Wings (raise up when happy/celebrating!) */}
          <ellipse
            cx={isCelebrating ? '28' : '38'}
            cy={isCelebrating ? '106' : '122'}
            rx="22"
            ry="36"
            transform={isCelebrating ? 'rotate(38 28 106)' : 'rotate(-14 38 122)'}
            fill="#581C87"
          />
          <ellipse
            cx={isCelebrating ? '172' : '162'}
            cy={isCelebrating ? '106' : '122'}
            rx="22"
            ry="36"
            transform={isCelebrating ? 'rotate(-38 172 106)' : 'rotate(14 162 122)'}
            fill="#581C87"
          />

          {/* Main Plump Body */}
          <ellipse cx="100" cy="112" rx="64" ry="66" fill="url(#owlBodyGrad)" />

          {/* Cute Scholar Crown / Tuft Feather */}
          <path d="M90 48 Q100 32 110 48 Q100 44 90 48 Z" fill="#C084FC" />

          {/* Belly */}
          <ellipse cx="100" cy="138" rx="40" ry="34" fill="url(#owlBellyGrad)" />
          {/* Belly feather waves */}
          <path
            d="M82 132 Q88 139 94 132 M94 132 Q100 139 106 132 M106 132 Q112 139 118 132"
            stroke="#C084FC"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M88 146 Q94 153 100 146 M100 146 Q106 153 112 146"
            stroke="#C084FC"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eye Glasses / Rings */}
          <circle cx="74" cy="88" r="24" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="4" />
          <circle cx="126" cy="88" r="24" fill="#FFFFFF" stroke="#E9D5FF" strokeWidth="4" />

          {/* Eyes based on mood */}
          {mood === 'celebrate' ? (
            <g stroke="#1E1B4B" strokeWidth="5.5" strokeLinecap="round" fill="none">
              <path d="M62 90 Q74 74 86 90" />
              <path d="M114 90 Q126 74 138 90" />
            </g>
          ) : (
            <g>
              <circle
                cx={isThinking ? 79 : 77}
                cy={isThinking ? 84 : 89}
                r="11.5"
                fill="#1E1B4B"
              />
              <circle
                cx={isThinking ? 131 : 123}
                cy={isThinking ? 84 : 89}
                r="11.5"
                fill="#1E1B4B"
              />
              {/* Eye Sparkles */}
              <circle cx={isThinking ? 83 : 81} cy={isThinking ? 80 : 84} r="4.2" fill="#FFFFFF" />
              <circle cx={isThinking ? 135 : 127} cy={isThinking ? 80 : 84} r="4.2" fill="#FFFFFF" />
              <circle cx="73" cy="94" r="2" fill="#FFFFFF" />
              <circle cx="119" cy="94" r="2" fill="#FFFFFF" />

              {/* Encouraging gentle eyebrows */}
              {isEncouraging && (
                <g stroke="#581C87" strokeWidth="4" strokeLinecap="round">
                  <line x1="56" y1="68" x2="78" y2="62" />
                  <line x1="144" y1="68" x2="122" y2="62" />
                </g>
              )}
            </g>
          )}

          {/* Rosy Cheeks */}
          <ellipse cx="52" cy="105" rx="8" ry="4.5" fill="#F472B6" opacity="0.55" />
          <ellipse cx="148" cy="105" rx="8" ry="4.5" fill="#F472B6" opacity="0.55" />

          {/* Beak */}
          {isCelebrating ? (
            <g>
              <path d="M100 95 L89 109 Q100 116 111 109 Z" fill="#FBBF24" />
              <path d="M92 109 Q100 121 108 109 Z" fill="#F59E0B" />
            </g>
          ) : (
            <g>
              <path d="M100 96 L90 110 Q100 118 110 110 Z" fill="#FBBF24" />
              <path d="M100 96 L93 106 Q100 110 107 106 Z" fill="#FDE68A" />
            </g>
          )}

          {/* Cute Orange Feet */}
          <ellipse cx="81" cy="176" rx="12" ry="6.5" fill="#F59E0B" />
          <ellipse cx="119" cy="176" rx="12" ry="6.5" fill="#F59E0B" />
        </svg>
      </div>

      {speech && (
        <div className="relative bg-white dark:bg-[#252038] border-2 border-owl-200 dark:border-owl-800 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-100 shadow-sm max-w-md">
          <div className="hidden sm:block absolute -left-2 top-1/2 -translate-y-1/2 w-3 h-3 bg-white dark:bg-[#252038] border-l-2 border-b-2 border-owl-200 dark:border-owl-800 rotate-45" />
          {speech}
        </div>
      )}
    </div>
  );
};
