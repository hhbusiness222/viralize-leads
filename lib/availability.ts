import { sql, ensureSchema } from "./db";
import { tz as viewerTz, zonedParts } from "./time";
import { offsetMin } from "./zones";

// dow: 0 = Monday ... 6 = Sunday. Minutes from midnight. Each row is saved in the rep's own time zone (column tz)
// and converted to whoever is looking at it.
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export type Window = { rep: string; dow: number; s: number; e: number };

const h = (x: number) => x * 60;
function weekly(rep: string, days: number[], s: number, e: number): Window[] {
  return days.map((dow) => ({ rep, dow, s: h(s), e: h(e) }));
}
// Placeholder availability so the page has something to show. Everyone can overwrite theirs.
export const SAMPLE_AVAILABILITY: Window[] = [
  ...weekly("Hunter", [0, 1, 2, 3, 4], 9, 12), ...weekly("Hunter", [0, 1, 2, 3, 4], 14, 18), ...weekly("Hunter", [5], 10, 14),
  ...weekly("Jamal", [0, 1, 2, 3], 12, 20), ...weekly("Jamal", [5], 9, 13),
  ...weekly("Jaxson", [0, 2, 4], 10, 16), ...weekly("Jaxson", [1, 3], 17, 21), ...weekly("Jaxson", [5], 11, 15),
  ...weekly("Cameron", [1, 2, 3, 4, 5], 9, 13), ...weekly("Cameron", [1, 2, 3, 4], 15, 17.5),
  ...weekly("Marcus", [0, 1, 2, 3, 4], 18, 21), ...weekly("Marcus", [6], 12, 16),
  ...weekly("Headsick", [0, 1, 2, 3, 4], 17, 20), ...weekly("Headsick", [5], 9, 14),
  ...weekly("Sebastian", [0, 2, 3], 9, 15), ...weekly("Sebastian", [6], 10, 14),
];

/** Shift a weekly window from one zone to another, splitting it if it crosses midnight. */
function shift(w: Window, from: string, to: string): Window[] {
  const delta = offsetMin(to) - offsetMin(from);
  if (!delta) return [w];
  const s = w.s + delta, e = w.e + delta, out: Window[] = [];
  const day = (n: number) => ((w.dow + n) % 7 + 7) % 7;
  for (const k of [-1, 0, 1]) {
    const lo = Math.max(s, k * 1440), hi = Math.min(e, (k + 1) * 1440);
    if (hi > lo) out.push({ rep: w.rep, dow: day(k), s: lo - k * 1440, e: hi - k * 1440 });
  }
  return out;
}

/** Everyone's weekly availability, in the given time zone (default: the viewer's). */
export async function getAvailability(target?: string): Promise<Window[]> {
  await ensureSchema();
  const to = target || viewerTz();
  const rows = await sql`select rep, dow, start_min, end_min, tz from availability order by rep, dow, start_min`;
  const out: Window[] = [];
  for (const r of rows as any[]) out.push(...shift({ rep: r.rep, dow: r.dow, s: r.start_min, e: r.end_min }, r.tz || "America/Toronto", to));
  return out.sort((a, b) => a.rep.localeCompare(b.rep) || a.dow - b.dow || a.s - b.s);
}

/** A rep's saved time zone (defaults to Eastern; Jaxson defaults to Calgary). */
export async function repZone(rep: string): Promise<string> {
  await ensureSchema();
  const r = await sql`select value from settings where key = 'rep_tz'`;
  const map = (r[0]?.value as Record<string, string>) || { Jaxson: "America/Edmonton" };
  return map[rep] || "America/Toronto";
}

/** Today's day of week (0 = Mon) and minutes since midnight, in the app's time zone. */
export function nowInTz() {
  const p = zonedParts(new Date());
  const sun0 = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
  return { dow: (sun0 + 6) % 7, min: p.h * 60 + p.min, y: p.y, m: p.m, d: p.d };
}

/** YYYY-MM-DD of the given weekday in the current week (week starts Monday). */
export function dateOfDow(dow: number) {
  const n = nowInTz();
  const base = Date.UTC(n.y, n.m - 1, n.d) + (dow - n.dow) * 86400000;
  return new Date(base).toISOString().slice(0, 10);
}

export function fmtMin(m: number) {
  if (m >= 1440) return "12am"; // end of the day. Without this, 24:00 read as "12pm".
  const hh = Math.floor(m / 60), mm = m % 60;
  const ap = hh >= 12 ? "pm" : "am";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return mm ? `${h12}:${String(mm).padStart(2, "0")}${ap}` : `${h12}${ap}`;
}
export function toHHMM(m: number) {
  if (m >= 1440) return "00:00"; // end of day; saving reads a 00:00 end as end of day
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
export function fromHHMM(v: string): number | null {
  const x = /^(\d{1,2}):(\d{2})$/.exec(v || "");
  if (!x) return null;
  const n = Number(x[1]) * 60 + Number(x[2]);
  return n >= 0 && n <= 1440 ? n : null;
}
