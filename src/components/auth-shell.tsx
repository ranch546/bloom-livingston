import { SafeImg } from "./safe-img";
import { BloomReel } from "./bloom-reel";
import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children, reel = false }: { title: string; subtitle?: string; children: ReactNode; reel?: boolean }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">
      <div className={`relative ${reel ? "min-h-[460px]" : "hidden md:block"}`}>
        {reel ? <BloomReel /> : (
          <>
            <SafeImg src="/bloom-street.jpg" alt="A stone lane lined with flowerpots and pink geraniums" className="absolute inset-0 h-full w-full object-cover object-[center_42%]" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <div className="absolute bottom-0 p-8 text-white">
              <p className="text-2xl leading-tight">Bloom</p>
              <p className="mt-1 text-sm text-white/90">Where the neighborhood comes to life</p>
              <p className="mt-2 text-sm text-white/80">Livingston only. Your street stays off the public page.</p>
            </div>
          </>
        )}
      </div>
      <div className="p-8 md:p-12">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="muted mt-1 text-sm">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
