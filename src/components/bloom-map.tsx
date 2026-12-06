"use client";
import { useState } from "react";
import { PLACES } from "@/lib/town";

export function BloomMap() {
  const [id, setId] = useState<(typeof PLACES)[number]["id"]>(PLACES[0].id);
  const [full, setFull] = useState(false);
  const place = PLACES.find((p) => p.id === id) ?? PLACES[0];
  return (
    <div className={full ? "fixed inset-4 z-50 flex flex-col rounded-3xl border border-black bg-white p-4 shadow-2xl" : "space-y-4"}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm">Schematic of public places. Homes are not on this map.</p>
        <button type="button" className="btn-secondary" onClick={() => setFull((v) => !v)}>{full ? "Close" : "Expand"}</button>
      </div>
      <div className={`relative overflow-hidden rounded-3xl border border-forest/15 bg-sand ${full ? "min-h-0 flex-1" : "aspect-[4/3]"}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label="Schematic map of public places in Livingston">
          <rect width="100" height="100" fill="#F6F0E6" />
          <path d="M8 78 C 30 70, 40 60, 92 62" fill="none" stroke="#8E4536" strokeWidth="0.7" />
          <path d="M18 20 C 40 30, 55 40, 80 88" fill="none" stroke="#8E4536" strokeWidth="0.45" strokeDasharray="1.2 1.2" />
          <text x="6" y="10" fontSize="3.2" fill="#2B2428">Livingston · public places</text>
          {PLACES.map((p) => (
            <g
              key={p.id}
              role="button"
              tabIndex={0}
              aria-label={p.name}
              aria-pressed={p.id === id}
              className="cursor-pointer"
              onClick={() => setId(p.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setId(p.id); }
              }}
            >
              <circle cx={p.x} cy={p.y} r={p.id === id ? 3.2 : 2.2} fill={p.id === id ? "#8E4536" : "#fff"} stroke="#8E4536" strokeWidth="0.6" />
              <text x={p.x + 3.5} y={p.y + 1} fontSize="2.6" fill="#2B2428">{p.name}</text>
            </g>
          ))}
        </svg>
      </div>
      <article className="card p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em]">Selected</p>
        <h2 className="mt-1 text-2xl">{place.name}</h2>
        <p className="mt-1 text-sm">{place.area}</p>
        <p className="muted mt-2 text-sm">{place.note}</p>
        <a className="link mt-3 inline-block text-sm" href={place.href} target="_blank" rel="noreferrer">Open the public source</a>
      </article>
    </div>
  );
}
