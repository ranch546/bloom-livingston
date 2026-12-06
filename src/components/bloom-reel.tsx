"use client";
import { useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export function BloomReel() {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  function toggle() {
    const v = ref.current;
    if (!v) return;
    const next = !v.muted;
    v.muted = next;
    if (!next) { v.volume = 1; void v.play(); }
    setMuted(next);
  }
  return (
    <>
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover object-center"
        src="/bloom-ad.mp4?v=5"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label="A 40 second Bloom film. Tired of group chats, then a walk through the neighborhood: people, a listing, town projects, and Bloom Agent."
      />
      <button type="button" onClick={toggle} className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold text-white">
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        {muted ? "Sound on" : "Sound off"}
      </button>
    </>
  );
}
