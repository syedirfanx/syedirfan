import { useEffect, useState } from 'react';
import { isSafeHref } from '../lib/router.ts';

interface MediaPlateProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function MediaPlate({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
  priority = false,
}: MediaPlateProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeHref(src);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-[#0E0C1C] border border-[#262040] transition-all duration-300 hover:border-[#00E5FF]/55 hover:shadow-[0_0_32px_rgba(0,229,255,0.12)] ${className}`}
    >
      {validSrc && !failed ? (
        <>
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover contrast-[1.04] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${imgClassName}`}
          />
          <div
            aria-hidden="true"
            className="media-synthwave-tint pointer-events-none absolute inset-0"
          />
        </>
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
          style={{
            background:
              'radial-gradient(circle at 25% 20%, rgba(255,46,136,0.16), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0,229,255,0.14), transparent 55%), linear-gradient(160deg, #131026 0%, #090814 100%)',
          }}
        >
          <div className="w-12 h-px bg-gradient-to-r from-[#FF2E88] to-[#00E5FF] mb-4" />
          <p className="font-editorial text-xl text-[#F4F2FF]/90 tracking-tight max-w-xs text-balance">
            {fallbackTitle}
          </p>
        </div>
      )}
    </div>
  );
}
