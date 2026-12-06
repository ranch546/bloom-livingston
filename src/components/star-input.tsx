"use client";
import { useState } from "react";
export function StarInput({ name, initial = 0 }: { name: string; initial?: number }) {
  const [v, setV] = useState(initial); const [h, setH] = useState(0);
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      <input type="hidden" name={name} value={v} />
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={v === i} aria-label={`${i} star${i > 1 ? "s" : ""}`} onMouseEnter={() => setH(i)} onMouseLeave={() => setH(0)} onClick={() => setV(i)} className="text-amber-500">
          <svg width="26" height="26" viewBox="0 0 20 20" fill={(h || v) >= i ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.3"><path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" /></svg>
        </button>
      ))}
    </div>
  );
}
