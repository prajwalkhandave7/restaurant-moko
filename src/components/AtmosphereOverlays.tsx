import React from 'react';

interface AtmosphereOverlaysProps {
  goboRef: React.RefObject<HTMLDivElement | null>;
  lightTint: string;
  hasSteam: boolean;
  reducedMotion: boolean;
}

export const AtmosphereOverlays: React.FC<AtmosphereOverlaysProps> = ({
  goboRef,
  hasSteam,
  reducedMotion,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-[9] overflow-hidden" aria-hidden="true">
      {/* 1. Crisp, ultra-subtle window-light leaf shadows (no milky background rect) */}
      <div
        ref={goboRef}
        className="absolute -inset-[18%] opacity-[0.11]"
        style={{ mixBlendMode: 'multiply' }}
      >
        <svg
          viewBox="0 0 1200 900"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <filter id="goboBlur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="28" />
            </filter>
          </defs>

          <g filter="url(#goboBlur)" fill="#2B241C" opacity="0.72">
            <ellipse cx="160" cy="130" rx="140" ry="48" transform="rotate(-28 160 130)" />
            <ellipse cx="300" cy="200" rx="115" ry="40" transform="rotate(-14 300 200)" />
            <ellipse cx="100" cy="300" rx="150" ry="50" transform="rotate(-38 100 300)" />
            <ellipse cx="920" cy="230" rx="150" ry="52" transform="rotate(-24 920 230)" />
            <ellipse cx="1040" cy="360" rx="135" ry="46" transform="rotate(-12 1040 360)" />
            <ellipse cx="780" cy="700" rx="160" ry="54" transform="rotate(22 780 700)" />
            <ellipse cx="260" cy="760" rx="170" ry="52" transform="rotate(-20 260 760)" />
          </g>
        </svg>
      </div>

      {/* 2. Gentle edge vignette framing (leaves center 100% full contrast) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 54%, transparent 58%, rgba(10, 8, 6, 0.22) 100%)',
        }}
      />

      {/* 3. Subtle 2.5% tactile film grain */}
      <div
        className={`absolute -inset-[10%] opacity-[0.025] ${
          reducedMotion ? '' : 'film-grain-layer'
        }`}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: '180px 180px',
        }}
      />

      {/* 4. Whisper-thin steam strictly above the front hot dish (never fogs the stage) */}
      <div
        className={`absolute left-1/2 top-[67%] -translate-x-1/2 -translate-y-1/2 w-[170px] h-[115px] transition-opacity duration-700 ${
          hasSteam ? 'opacity-[0.18]' : 'opacity-0'
        }`}
        style={{ mixBlendMode: 'screen' }}
      >
        <svg viewBox="0 0 220 160" className="h-full w-full overflow-visible">
          <defs>
            <filter id="steamSoft" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <linearGradient id="steamGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
              <stop offset="60%" stopColor="#ffffff" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g filter="url(#steamSoft)" className="steam-wisp">
            <path
              d="M82,140 C70,110 95,88 84,58 C75,38 92,20 88,6"
              fill="none"
              stroke="url(#steamGrad)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M138,136 C150,106 126,84 140,56 C148,36 132,18 138,6"
              fill="none"
              stroke="url(#steamGrad)"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </g>
          <g filter="url(#steamSoft)" className="steam-wisp-delayed">
            <path
              d="M110,145 C98,116 122,92 108,62 C100,40 116,22 112,8"
              fill="none"
              stroke="url(#steamGrad)"
              strokeWidth="13"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
