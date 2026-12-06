export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export type WorkingHours = Partial<Record<DayKey, [string, string][]>>;
export type OpenSlot = { key: string; label: string };

export const DAY_NAMES: { key: DayKey; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const SHORT: Record<DayKey, string> = { sun: "Sun", mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat" };

export function parseHours(raw: unknown): WorkingHours {
  let value = raw;
  if (typeof raw === "string") {
    try { value = JSON.parse(raw); } catch { return {}; }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: WorkingHours = {};
  for (const day of DAY_KEYS) {
    const blocks = (value as Record<string, unknown>)[day];
    if (!Array.isArray(blocks)) continue;
    const clean: [string, string][] = [];
    for (const block of blocks) {
      if (!Array.isArray(block) || typeof block[0] !== "string" || typeof block[1] !== "string") continue;
      const start = block[0].slice(0, 5);
      const end = block[1].slice(0, 5);
      if (start < end) clean.push([start, end]);
    }
    if (clean.length) out[day] = clean.slice(0, 2);
  }
  return out;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function hourSlices(start: string, end: string): [string, string][] {
  const toMin = (s: string) => {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const fromMin = (n: number) => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
  const a = toMin(start);
  const b = toMin(end);
  const out: [string, string][] = [];
  for (let t = a; t + 60 <= b; t += 60) out.push([fromMin(t), fromMin(t + 60)]);
  if (!out.length && a < b) out.push([start, end]);
  return out;
}

function clock(hhmm: string) {
  const [hRaw, mRaw] = hhmm.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw || 0);
  const ap = h >= 12 ? "pm" : "am";
  const hr = h % 12 || 12;
  return m ? `${hr}:${pad(m)}${ap}` : `${hr}${ap}`;
}

export function labelFor(key: string) {
  const [date, start, end] = key.split("|");
  if (!date || !start || !end) return key;
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(+d)) return key;
  const pretty = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${SHORT[DAY_KEYS[d.getDay()]]} ${pretty} · ${clock(start)}–${clock(end)}`;
}

/** Open blocks from posted working hours, skipping ones already requested or confirmed. */
export function openSlots(hours: WorkingHours, taken: Set<string>, from = new Date(), days = 14): OpenSlot[] {
  const slots: OpenSlot[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + i);
    const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    for (const [blockStart, blockEnd] of hours[DAY_KEYS[d.getDay()]] ?? []) {
      for (const [start, end] of hourSlices(blockStart, blockEnd)) {
        if (i === 0) {
          const [h, m] = start.split(":").map(Number);
          const now = new Date();
          if (h < now.getHours() || (h === now.getHours() && m <= now.getMinutes())) continue;
        }
        const key = `${ymd}|${start}|${end}`;
        if (taken.has(key)) continue;
        slots.push({ key, label: labelFor(key) });
      }
    }
  }
  return slots;
}

/** Match one open block when the sentence names a weekday and/or a time. */
export function guessSlot(message: string, slots: OpenSlot[]): OpenSlot | null {
  const m = message.toLowerCase();
  const day = DAY_KEYS.find((key) => {
    const full = DAY_NAMES.find((d) => d.key === key)?.label.toLowerCase() ?? "";
    return m.includes(full) || new RegExp(`\\b${key}\\b`).test(m);
  });
  const tm = m.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) ?? m.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!day && !tm) return null;
  let want = "";
  if (tm) {
    let h = Number(tm[1]);
    const min = tm[2] ?? "00";
    const ap = tm[3];
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (!ap && h <= 7) h += 12;
    want = `${pad(h)}:${min}`;
  }
  const hits = slots.filter((s) => {
    const [date, start] = s.key.split("|");
    const d = new Date(`${date}T12:00:00`);
    if (day && DAY_KEYS[d.getDay()] !== day) return false;
    if (want && start !== want && !start.startsWith(want.slice(0, 2))) return false;
    return true;
  });
  return hits[0] ?? null;
}
