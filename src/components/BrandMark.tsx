import { useId } from 'react';

interface BrandMarkProps {
  className?: string;
  decorative?: boolean;
}

/**
 * Shared hexagonal S brand emblem matching /public/favicon.svg.
 * Uses unique SVG gradient IDs per instance so multiple marks can coexist cleanly.
 */
export function BrandMark({ className = 'w-6 h-6', decorative = true }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `bm-bg-${uid}`;
  const edgeId = `bm-edge-${uid}`;
  const topId = `bm-top-${uid}`;
  const botId = `bm-bot-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Syed Irfan emblem'}
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B2330" />
          <stop offset="55%" stopColor="#11161E" />
          <stop offset="100%" stopColor="#0B0E14" />
        </linearGradient>
        <linearGradient id={edgeId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4D7EE" stopOpacity="0.88" />
          <stop offset="48%" stopColor="#3B4659" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#8EB2DC" stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id={topId} x1="16" y1="14" x2="31" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D3DFEE" />
        </linearGradient>
        <linearGradient id={botId} x1="17" y1="25" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#AAC8EB" />
          <stop offset="100%" stopColor="#6D94C2" />
        </linearGradient>
      </defs>

      <polygon
        points="24,2.5 42.6,13.25 42.6,34.75 24,45.5 5.4,34.75 5.4,13.25"
        fill={`url(#${bgId})`}
        stroke={`url(#${edgeId})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <polygon
        points="24,6.5 39.15,15.25 39.15,32.75 24,41.5 8.85,32.75 8.85,15.25"
        stroke="#8EB2DC"
        strokeWidth="0.65"
        strokeLinejoin="round"
        strokeOpacity="0.22"
      />
      <polygon
        points="31.6,13.8 19,13.8 16.4,16.4 16.4,20.5 19,23.1 29.8,23.1 27.8,20 19.9,20 19.9,16.9 29.7,16.9"
        fill={`url(#${topId})`}
      />
      <polygon
        points="16.4,34.2 29,34.2 31.6,31.6 31.6,27.5 29,24.9 18.2,24.9 20.2,28 28.1,28 28.1,31.1 18.3,31.1"
        fill={`url(#${botId})`}
      />
    </svg>
  );
}
