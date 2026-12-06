"use client";
import { useState } from "react";

export function Appreciate({ start }: { start: number }) {
  const [n, setN] = useState(start);
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      className={`btn-secondary !min-h-10 !px-4 !py-2 text-sm ${on ? "bg-forest-light" : ""}`}
      onClick={() => { setOn((v) => !v); setN((v) => v + (on ? -1 : 1)); }}
      aria-pressed={on}
    >
      {on ? "Appreciated" : "Appreciate the idea"} · {n}
    </button>
  );
}
