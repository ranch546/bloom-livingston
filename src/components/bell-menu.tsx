"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell } from "lucide-react";
import { timeAgo } from "@/lib/format";

type Note = { id: number; title: string; body: string | null; link: string | null; read: boolean; createdAt: string };

export function BellMenu({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(352, window.innerWidth - 24);
      const left = Math.max(12, Math.min(r.right - width, window.innerWidth - width - 12));
      setPos({ top: r.bottom + 8, left, width });
    };
    place();
    window.addEventListener("resize", place);
    let stop = false;
    setNotes(null);
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: Note[]) => { if (!stop) setNotes(rows); })
      .catch(() => { if (!stop) setNotes([]); });
    const onDoc = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { stop = true; window.removeEventListener("resize", place); document.removeEventListener("pointerdown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-label={`Notifications${count ? `, ${count} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative grid h-10 w-10 place-items-center rounded-full text-charcoal/80 hover:bg-forest-light"
      >
        <Bell size={20} />
        {!!count && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[10px] font-semibold text-white">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && pos && createPortal(
        <div ref={panel} role="dialog" aria-label="Notifications" className="fixed z-50 overflow-hidden rounded-2xl border border-charcoal/10 bg-paper shadow-xl" style={{ top: pos.top, left: pos.left, width: pos.width }}>
          <div className="flex items-center justify-between gap-3 border-b border-charcoal/10 px-4 py-3">
            <p className="font-display text-lg font-semibold">Notifications</p>
            <Link href="/notifications" className="text-sm font-semibold text-forest hover:underline" onClick={() => setOpen(false)}>See all</Link>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notes === null ? <p className="muted px-4 py-6 text-sm">Loading…</p> : notes.length === 0 ? <p className="muted px-4 py-6 text-sm">You’re all caught up.</p> : (
              <ul className="divide-y divide-charcoal/10">
                {notes.map((n) => (
                  <li key={n.id}>
                    <Link href={n.link ?? "/notifications"} onClick={() => setOpen(false)} className={`block px-4 py-3 hover:bg-beige ${n.read ? "" : "bg-forest-light/60"}`}>
                      <p className={`text-sm leading-snug ${n.read ? "" : "font-semibold"}`}>{n.title}</p>
                      <p className="muted mt-0.5 text-xs">{timeAgo(n.createdAt)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
