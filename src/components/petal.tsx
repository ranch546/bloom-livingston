import { SafeImg } from "./safe-img";
import { u } from "@/lib/img";
import type { ReactNode } from "react";

export function PetalPage({ eyebrow, title, lede, image, imageSrc, alt, children }: { eyebrow: string; title: string; lede: string; image?: string; imageSrc?: string; alt?: string; children: ReactNode }) {
  const src = imageSrc ?? (image ? u(image, 1400) : null);
  return (
    <div className="space-y-8">
      <header className="grid items-end gap-6 md:grid-cols-[1.15fr_.85fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest">{eyebrow}</p>
          <h1 className="mt-2 text-5xl leading-none md:text-6xl">{title}</h1>
          <p className="muted mt-4 max-w-xl text-xl leading-relaxed">{lede}</p>
        </div>
        {src && <SafeImg src={src} alt={alt ?? ""} className={`aspect-[5/4] w-full rounded-3xl object-cover ${imageSrc ? "object-left-top" : ""}`} />}
      </header>
      {children}
    </div>
  );
}
