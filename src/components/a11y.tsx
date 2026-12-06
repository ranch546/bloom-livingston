"use client";
import { useEffect, useState } from "react";

export function A11yBar() {
  const [text, setText] = useState<"md" | "lg">("md");
  const [contrast, setContrast] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const t = localStorage.getItem("lb-text");
    const c = localStorage.getItem("lb-contrast");
    if (t === "lg") { setText("lg"); document.documentElement.dataset.text = "lg"; }
    if (c === "1") { setContrast(true); document.documentElement.dataset.contrast = "high"; }
  }, []);
  return (
    <div className="flex items-center gap-1">
      <button type="button" className="min-h-11 rounded-full px-3 py-2 text-sm font-semibold text-charcoal/80 hover:bg-sand" aria-pressed={reading} onClick={() => {
        const synth = window.speechSynthesis;
        if (!synth) return;
        if (synth.speaking) { synth.cancel(); setReading(false); return; }
        const main = document.querySelector("main");
        const spoken = (main?.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 3500);
        if (!spoken) return;
        const utter = new SpeechSynthesisUtterance(spoken);
        utter.rate = 1;
        utter.onend = () => setReading(false);
        utter.onerror = () => setReading(false);
        setReading(true);
        synth.speak(utter);
      }}>{reading ? "Stop" : "Read"}</button>
      <button type="button" className="min-h-11 rounded-full px-3 py-2 text-sm font-semibold text-charcoal/80 hover:bg-sand" aria-pressed={text === "lg"} onClick={() => {
        const next = text === "lg" ? "md" : "lg";
        setText(next);
        if (next === "lg") document.documentElement.dataset.text = "lg"; else delete document.documentElement.dataset.text;
        localStorage.setItem("lb-text", next);
      }}>A+</button>
      <button type="button" className="min-h-11 rounded-full px-3 py-2 text-sm font-semibold text-charcoal/80 hover:bg-sand" aria-pressed={contrast} onClick={() => {
        const next = !contrast;
        setContrast(next);
        if (next) document.documentElement.dataset.contrast = "high"; else delete document.documentElement.dataset.contrast;
        localStorage.setItem("lb-contrast", next ? "1" : "0");
      }}>Contrast</button>
    </div>
  );
}
