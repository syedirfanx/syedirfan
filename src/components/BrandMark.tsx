interface BrandMarkProps {
  className?: string;
  decorative?: boolean;
}

/**
 * Flat 2D hexagonal S brand emblem matching /public/favicon.svg.
 * Uses solid colors only — no gradients or 3D bevels.
 */
export function BrandMark({ className = 'w-6 h-6', decorative = true }: BrandMarkProps) {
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
      <polygon
        points="24,2.5 42.6,13.25 42.6,34.75 24,45.5 5.4,34.75 5.4,13.25"
        fill="#11161E"
        stroke="#8EB2DC"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon
        points="31.6,13.8 19,13.8 16.4,16.4 16.4,20.5 19,23.1 29.8,23.1 27.8,20 19.9,20 19.9,16.9 29.7,16.9"
        fill="#F2F4F7"
      />
      <polygon
        points="16.4,34.2 29,34.2 31.6,31.6 31.6,27.5 29,24.9 18.2,24.9 20.2,28 28.1,28 28.1,31.1 18.3,31.1"
        fill="#8EB2DC"
      />
    </svg>
  );
}
