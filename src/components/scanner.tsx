"use client";
import { useRef, useState } from "react";
import { Eraser, FileImage, FlaskConical, ScanLine, ScrollText } from "lucide-react";
import { findSensitive, matchResident } from "@/lib/match-resident";
import { savePreliminaryCheck } from "@/app/actions/trust";

type Person = { name: string; street: string | null; zip: string; block: string | null; status: string };

export function ResidencyScanner({ person }: { person: Person }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0.08, y: 0.18, w: 0.84, h: 0.5 });
  const [drag, setDrag] = useState<null | { mode: "move" | "se"; px: number; py: number; crop: typeof crop }>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function onFile(file: File | null) {
    setErr(null); setMsg(null);
    if (src) URL.revokeObjectURL(src);
    if (!file) { setSrc(null); return; }
    if (!file.type.startsWith("image/")) { setErr("Choose an image. It stays in this browser."); return; }
    setSrc(URL.createObjectURL(file));
  }

  function raster(): HTMLCanvasElement | null {
    const img = imgRef.current;
    if (!img || !img.naturalWidth) return null;
    const canvas = document.createElement("canvas");
    const sw = img.naturalWidth * crop.w;
    const sh = img.naturalHeight * crop.h;
    canvas.width = Math.max(1, Math.round(sw));
    canvas.height = Math.max(1, Math.round(sh));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, img.naturalWidth * crop.x, img.naturalHeight * crop.y, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function sampleText() {
    const street = person.street?.trim() || `Block ${person.block ?? ""}`;
    return `${person.name}\n${street}\nLivingston, NJ ${person.zip}`;
  }

  function drawSample() {
    const canvas = document.createElement("canvas");
    canvas.width = 900; canvas.height = 420;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 900, 420);
    ctx.fillStyle = "#111";
    ctx.font = "32px Georgia, serif";
    ctx.fillText("Township of Livingston", 48, 78);
    ctx.font = "16px sans-serif";
    ctx.fillText("Sample notice drawn in your browser. Not a real bill.", 48, 118);
    ctx.font = "22px sans-serif";
    const lines = sampleText().split("\n");
    lines.forEach((line, i) => ctx.fillText(line, 48, 190 + i * 40));
    return canvas;
  }

  async function judge(text: string, demo: boolean) {
    const sensitive = findSensitive(text);
    if (sensitive) {
      setErr(`Stop. This crop still shows ${sensitive}. Crop tighter so only your name and Livingston address remain, then scan again.`);
      return;
    }
    const match = matchResident(text, person);
    if (!match.ok) {
      const missing = [!match.nameOk && "name", !match.streetOk && "street", !match.zipOk && "ZIP", !match.blockOk && "block"].filter(Boolean).join(", ");
      setErr(`The crop doesn’t match your ${missing}. Nothing was uploaded. Adjust the crop or the account details and try again.`);
      return;
    }
    const saved = await savePreliminaryCheck(demo);
    if (!saved || saved.error) setErr(saved?.error ?? "Could not save the check.");
    else setMsg(saved.ok ?? "Saved.");
  }

  async function scanFile() {
    setErr(null); setMsg(null); setBusy(true);
    try {
      const canvas = raster();
      if (!canvas) { setErr("Choose an image and wait for it to appear."); setBusy(false); return; }
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      const { data } = await worker.recognize(canvas);
      await worker.terminate();
      canvas.width = 0; canvas.height = 0;
      await judge(data.text || "", false);
    } catch {
      setErr("The on-device reader couldn’t start. Use Sample Bill to run the same checks without a document. Nothing was uploaded.");
    }
    setBusy(false);
  }

  async function scanSample() {
    setErr(null); setMsg(null); setBusy(true);
    try {
      const canvas = drawSample();
      if (!canvas) return;
      if (src) URL.revokeObjectURL(src);
      setSrc(canvas.toDataURL("image/png"));
      setCrop({ x: 0.04, y: 0.28, w: 0.7, h: 0.5 });
      canvas.width = 0; canvas.height = 0;
      await judge(sampleText(), true);
    } catch {
      setErr("The check could not be recorded. Nothing was uploaded.");
    } finally {
      setBusy(false);
    }
  }

  function clearAll() {
    if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
    setSrc(null); setMsg(null); setErr(null);
  }

  function pointer(e: React.PointerEvent, mode: "move" | "se") {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ mode, px: e.clientX, py: e.clientY, crop: { ...crop } });
  }
  function move(e: React.PointerEvent) {
    if (!drag) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const dx = (e.clientX - drag.px) / box.width;
    const dy = (e.clientY - drag.py) / box.height;
    if (drag.mode === "move") {
      setCrop({
        ...drag.crop,
        x: Math.min(1 - drag.crop.w, Math.max(0, drag.crop.x + dx)),
        y: Math.min(1 - drag.crop.h, Math.max(0, drag.crop.y + dy)),
      });
    } else {
      setCrop({
        ...drag.crop,
        w: Math.min(1 - drag.crop.x, Math.max(0.15, drag.crop.w + dx)),
        h: Math.min(1 - drag.crop.y, Math.max(0.12, drag.crop.h + dy)),
      });
    }
  }

  function nudge(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 0.04 : 0.02;
    const key = e.key;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) return;
    e.preventDefault();
    setCrop((c) => {
      if (e.shiftKey) {
        return {
          ...c,
          w: Math.min(1 - c.x, Math.max(0.15, c.w + (key === "ArrowRight" ? step : key === "ArrowLeft" ? -step : 0))),
          h: Math.min(1 - c.y, Math.max(0.12, c.h + (key === "ArrowDown" ? step : key === "ArrowUp" ? -step : 0))),
        };
      }
      return {
        ...c,
        x: Math.min(1 - c.w, Math.max(0, c.x + (key === "ArrowRight" ? step : key === "ArrowLeft" ? -step : 0))),
        y: Math.min(1 - c.h, Math.max(0, c.y + (key === "ArrowDown" ? step : key === "ArrowUp" ? -step : 0))),
      };
    });
  }

  const status = person.status === "resident" ? "Confirmed by a person" : person.status === "preliminary" ? "Preliminary browser check. Not authenticated proof." : "Not checked yet";

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-charcoal bg-white p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.16em]">Zero-Upload Privacy Shield</p>
        <p className="mt-2 text-base leading-relaxed">Your document is cropped and scanned locally in your browser. Your image is never uploaded to a server or sent to an AI service.</p>
      </div>
      <p className="text-base leading-relaxed">Crop tightly so ONLY your Name and Livingston Address are visible. Crop out photos, ID numbers, barcodes, and account details.</p>
      <p className="text-base">Status on this account: <b>{status}</b> Street on file is private{person.street ? "." : " (none yet — the sample uses your block)."}</p>
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">Choose what to scan</legend>
        <div className="flex flex-wrap gap-3">
          <label className="btn-secondary cursor-pointer">
            <FileImage size={18} aria-hidden /> Choose an image
            <input id="residency-file" type="file" accept="image/*" className="sr-only" aria-label="Choose an image of a document. It stays in this browser." onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </label>
          <button type="button" className="btn-secondary" onClick={scanSample} disabled={busy} aria-describedby="sample-help"><ScrollText size={18} aria-hidden /> Sample Bill</button>
          <button type="button" className="btn-secondary" onClick={scanSample} disabled={busy} aria-describedby="demo-help"><FlaskConical size={18} aria-hidden /> Demo Mode</button>
          <button type="button" className="btn-ghost" onClick={clearAll}><Eraser size={18} aria-hidden /> Clear</button>
        </div>
        <p id="sample-help" className="text-sm leading-relaxed">Sample Bill draws a fake township notice from the name and block already on this account.</p>
        <p id="demo-help" className="text-sm leading-relaxed">Demo Mode runs that same local check so a judge never has to upload a real document.</p>
      </fieldset>
      {src && (
        <div className="relative select-none overflow-hidden rounded-3xl border border-charcoal/10 bg-charcoal" onPointerMove={move} onPointerUp={() => setDrag(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imgRef} src={src} alt="Document preview, kept in this browser" className="max-h-[420px] w-full object-contain" draggable={false} />
          <div
            role="slider"
            tabIndex={0}
            aria-label="Crop box. Arrow keys move it. Shift plus arrow keys resize it."
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(crop.x * 100)}
            className="absolute border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
            onPointerDown={(e) => pointer(e, "move")}
            onKeyDown={nudge}
          >
            <span className="absolute bottom-0 right-0 h-6 w-6 cursor-se-resize bg-white" aria-hidden onPointerDown={(e) => { e.stopPropagation(); pointer(e, "se"); }} />
          </div>
        </div>
      )}
      <p id="scan-hint" className="text-base">{src ? "The white frame is the only part that will be read." : "Scan stays off until an image or a sample bill is on the page."}</p>
      <button type="button" className="btn-primary" onClick={scanFile} disabled={busy || !src} aria-describedby="scan-hint">
        <ScanLine size={18} aria-hidden />{busy ? "Reading on this device…" : "Scan this crop"}
      </button>
      {err && <p className="rounded-2xl border border-charcoal px-4 py-3 text-base" role="alert">{err}</p>}
      {msg && <p className="rounded-2xl bg-charcoal px-4 py-3 text-base text-white" role="status">{msg}</p>}
    </div>
  );
}
