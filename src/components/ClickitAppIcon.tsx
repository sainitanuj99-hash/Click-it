import React from 'react';

interface ClickitAppIconProps {
  className?: string;
  rounded?: boolean | string;
  shadow?: boolean;
}

/**
 * Clickit Official App Icon
 * Exact vector replication of the uploaded high-resolution "Upscaled app icon .png":
 * - Solid pitch-black square background (#000000)
 * - "Click" in signature brand orange (#01C6D7)
 * - "it" in brilliant white (#FFFFFF) with solid circular dot
 * - Mathematically centered with pixel-perfect geometric balance
 */
export const ClickitAppIcon: React.FC<ClickitAppIconProps> = ({
  className = 'w-20 h-20',
  rounded = 'rounded-2xl',
  shadow = true,
}) => {
  const roundedClass = typeof rounded === 'string' ? rounded : rounded ? 'rounded-2xl' : '';
  const shadowClass = shadow ? 'shadow-xl shadow-orange-500/20' : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden bg-[#022938] select-none border border-zinc-800/80 ${roundedClass} ${shadowClass} ${className}`}
      aria-label="Clickit App Icon"
    >
      <svg
        viewBox="0 0 512 512"
        className="w-full h-full object-contain"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
      >
        {/* Solid Black Canvas */}
        <rect width="512" height="512" fill="#022938" />

        {/* Centered Clickit Vector Wordmark */}
        <g transform="translate(256, 256) scale(0.385) translate(-596.5, -230)">
          <g transform="translate(60, 50)">
            {/* ==================== C ==================== */}
            <path
              d="M 215 220 C 215 315 160 365 95 365 C 24 365 -25 305 -25 210 C -25 115 28 55 102 55 C 165 55 210 102 212 165 L 155 165 C 152 125 128 98 100 98 C 55 98 25 145 25 210 C 25 275 55 322 100 322 C 142 322 165 282 168 220 Z"
              fill="#01C6D7"
            />

            {/* ==================== l ==================== */}
            <rect x="250" y="58" width="52" height="304" rx="4" fill="#01C6D7" />

            {/* ==================== i (Click) ==================== */}
            <rect x="335" y="150" width="52" height="212" rx="4" fill="#01C6D7" />
            <circle cx="361" cy="92" r="30" fill="#01C6D7" />

            {/* ==================== c ==================== */}
            <path
              d="M 580 225 C 580 312 535 365 480 365 C 418 365 376 312 376 256 C 376 195 420 145 481 145 C 536 145 577 190 579 235 L 528 235 C 525 206 505 186 481 186 C 446 186 425 220 425 256 C 425 294 446 324 481 324 C 505 324 526 304 528 275 L 580 275 Z"
              fill="#01C6D7"
            />

            {/* ==================== k ==================== */}
            <rect x="612" y="58" width="52" height="304" rx="4" fill="#01C6D7" />
            <polygon points="650,250 745,150 812,150 695,272" fill="#01C6D7" />
            <polygon points="685,255 780,362 848,362 725,232" fill="#01C6D7" />

            {/* ==================== i (it) ==================== */}
            <rect x="875" y="150" width="52" height="212" rx="4" fill="#FFFFFF" />
            <circle cx="901" cy="92" r="30" fill="#FFFFFF" />

            {/* ==================== t (it) ==================== */}
            <g transform="translate(960, 85)">
              <path
                d="M 52 0 L 52 65 L 108 65 L 108 106 L 52 106 L 52 215 C 52 252 70 274 110 274 C 122 274 133 271 138 268 L 138 310 C 129 314 114 316 98 316 C 45 316 8 285 8 224 L 8 106 L -16 106 L -16 65 L 8 65 L 8 0 Z"
                fill="#FFFFFF"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
