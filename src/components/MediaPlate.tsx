import { useEffect, useState } from 'react';
import { isSafeHref } from '../lib/router.ts';
import { BrandMark } from './BrandMark.tsx';

interface MediaPlateProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  themedShade?: boolean;
}

export function MediaPlate({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
  priority = false,
  themedShade = false,
}: MediaPlateProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeHref(src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-[#0E1219] border border-[#2A3242]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_46px_rgba(2,4,10,0.52)] transition-all duration-300 hover:border-[#8EB2DC]/55 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_26px_60px_rgba(2,4,10,0.66)] group/plate ${className}`}
    >
      {validSrc && !failed ? (
        <>
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              themedShade
                ? 'brightness-[0.98] contrast-[1.12] saturate-[0.88] group-hover:brightness-[1.04] group-hover:contrast-[1.14] group-hover:saturate-[1.02] group-hover/plate:brightness-[1.04] group-hover/plate:contrast-[1.14] group-hover/plate:saturate-[1.02]'
                : ''
            } ${imgClassName}`}
          />
          {themedShade && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(145deg,rgba(142,178,220,0.28)_0%,rgba(60,96,148,0.14)_45%,rgba(6,8,11,0.34)_100%)] mix-blend-soft-light transition-opacity duration-500 group-hover:opacity-65 group-hover/plate:opacity-65"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_52%,rgba(6,8,11,0.46)_100%)] transition-opacity duration-500 group-hover:opacity-75 group-hover/plate:opacity-75"
              />
            </>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(155deg,rgba(255,255,255,0.08)_0%,transparent_28%,transparent_100%)] opacity-55 group-hover/plate:opacity-85 transition-opacity duration-500"
          />
        </>
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
          style={{
            background:
              'radial-gradient(circle at 25% 20%, rgba(124,152,200,0.12), transparent 55%), radial-gradient(circle at 80% 85%, rgba(142,178,220,0.09), transparent 55%), linear-gradient(160deg, #151A22 0%, #0C0F14 100%)',
          }}
        >
          <BrandMark className="w-12 h-12 mb-4 opacity-80" decorative />
          <p className="font-editorial text-xl text-[#F2F4F7]/90 tracking-tight max-w-xs text-balance">
            {fallbackTitle}
          </p>
        </div>
      )}
    </div>
  );
}
