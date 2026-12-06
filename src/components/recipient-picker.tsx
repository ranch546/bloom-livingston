"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { Avatar } from "./ui";

type P = { id: number; name: string; avatarUrl: string | null; loc: string | null };
export function RecipientPicker({ people, initial }: { people: P[]; initial: number[] }) {
  const [sel, setSel] = useState<number[]>(initial.filter((id) => people.some((p) => p.id === id)));
  const [q, setQ] = useState("");
  const matches = people.filter((p) => !sel.includes(p.id) && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  return (
    <div>
      <label className="label" htmlFor="rp">To</label>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {sel.map((id) => { const p = people.find((x) => x.id === id)!; return (
          <span key={id} className="chip bg-forest-light !py-1 text-forest">{p.name}<button type="button" aria-label={`Remove ${p.name}`} onClick={() => setSel(sel.filter((x) => x !== id))}><X size={12} /></button><input type="hidden" name="to" value={id} /></span>
        ); })}
      </div>
      <input id="rp" className="input" placeholder="Search neighbors by name" value={q} onChange={(e) => setQ(e.target.value)} />
      {q && (
        <div className="mt-1 overflow-hidden rounded-xl border border-black/10">
          {matches.map((p) => (
            <button type="button" key={p.id} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-mist" onClick={() => { setSel([...sel, p.id]); setQ(""); }}>
              <Avatar name={p.name} src={p.avatarUrl} size={28} /><span className="text-sm">{p.name}</span><span className="muted text-xs">{p.loc}</span>
            </button>
          ))}
          {!matches.length && <p className="muted px-3 py-2 text-sm">No matches</p>}
        </div>
      )}
    </div>
  );
}
