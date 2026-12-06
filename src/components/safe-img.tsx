"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ImageOff } from "lucide-react";

export function SafeImg({ src, alt, className = "", style, fallbackLabel }: { src?: string | null; alt: string; className?: string; style?: CSSProperties; fallbackLabel?: string }) {
  const [broken, setBroken] = useState(!src);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // Catch images that failed before React hydrated (onError would have been missed).
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setBroken(true);
  }, []);
  if (broken) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-forest-light to-beige text-forest/70 ${className}`} style={style} role="img" aria-label={alt}>
        {fallbackLabel ? <span className="font-semibold">{fallbackLabel}</span> : <ImageOff size={22} />}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src!} alt={alt} className={className} style={style} loading="lazy" onError={() => setBroken(true)} />;
}
