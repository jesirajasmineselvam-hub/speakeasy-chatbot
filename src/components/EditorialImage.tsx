import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  compactFallback?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  compactFallback = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-100 to-teal-50/70 text-slate-500 ${className}`}
      >
        <BookOpen className={compactFallback ? 'h-4 w-4 text-teal-700' : 'h-6 w-6 text-teal-700'} aria-hidden="true" />
        {!compactFallback && fallbackLabel ? (
          <span className="mt-2 px-4 text-center font-editorial text-sm text-slate-700">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
