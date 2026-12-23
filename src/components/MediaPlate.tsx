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
      className={`relative overflow-hidden bg-[#13171E] border border-[#222833] shadow-[0_14px_34px_rgba(5,7,12,0.34)] transition-all duration-300 hover:border-[#8EB2DC]/50 ${className}`}
    >
      {validSrc && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${imgClassName}`}
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
          style={{
            background:
              'radial-gradient(circle at 25% 20%, rgba(124,152,200,0.12), transparent 55%), radial-gradient(circle at 80% 85%, rgba(142,178,220,0.09), transparent 55%), linear-gradient(160deg, #161B23 0%, #0E1118 100%)',
          }}
        >
          <div className="w-10 h-px bg-[#8EB2DC]/70 mb-4" />
          <p className="font-editorial text-xl text-[#F2F4F7]/90 tracking-tight max-w-xs text-balance">
            {fallbackTitle}
          </p>
        </div>
      )}
    </div>
  );
}
