import { sql, ensureSchema } from "./db";
import { getAvailability } from "./availability";
import { getCallsBetween, getSettings } from "./data";
import { fromLocalInput, zonedParts } from "./time";
import { EASTERN } from "./zones";

// Public booking for the website (viralize.ca). Slots are worked out in Eastern time from every rep's saved
// availability; a slot is open when at least one rep is available and has nothing booked over it.
export const SITE_CALL_LEN = 15;
const STEP = 30; // a slot starts every 30 minutes
const DAYS_AHEAD = 14;
const MIN_NOTICE_MS = 3 * 3600 * 1000;

type Busy = { rep: string; date: string; s: number; e: number };
type Slot = { at: Date; reps: string[] };

const pad = (n: number) => String(n).padStart(2, "0");

async function computeSlots(): Promise<Slot[]> {
  await ensureSchema();
  const now = new Date();
  const [settings, windows, calls] = await Promise.all([
    getSettings(),
    getAvailability(EASTERN),
    getCallsBetween(new Date(now.getTime() - 86400000), new Date(now.getTime() + (DAYS_AHEAD + 1) * 86400000)),
  ]);
  const reps = new Set(settings.reps);
  const busy: Busy[] = calls
    .filter((c) => c.call_at && c.call_rep && !["lost"].includes(c.stage))
    .map((c) => {
      const p = zonedParts(c.call_at!, EASTERN);
      const s = p.h * 60 + p.min;
      return { rep: c.call_rep, date: `${p.y}-${pad(p.m)}-${pad(p.d)}`, s, e: s + (c.call_len || 30) };
    });

  const t = zonedParts(now, EASTERN);
  const out: Slot[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const d = new Date(Date.UTC(t.y, t.m - 1, t.d + i));
    const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    const dow = (d.getUTCDay() + 6) % 7;
    const dayWins = windows.filter((w) => w.dow === dow && reps.has(w.rep));
    if (!dayWins.length) continue;
    for (let m = 0; m + SITE_CALL_LEN <= 1440; m += STEP) {
      const free = new Set<string>();
      for (const w of dayWins) {
        if (w.s > m || w.e < m + SITE_CALL_LEN) continue;
        const clash = busy.some((b) => b.rep === w.rep && b.date === date && m < b.e && b.s < m + SITE_CALL_LEN);
        if (!clash) free.add(w.rep);
      }
      if (!free.size) continue;
      const at = fromLocalInput(`${date}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`, EASTERN);
      if (!at || at.getTime() < now.getTime() + MIN_NOTICE_MS) continue;
      out.push({ at, reps: [...free] });
    }
  }
  return out;
}

export async function openSlots(): Promise<string[]> {
  return (await computeSlots()).map((s) => s.at.toISOString());
}

export type SiteBooking = {
  start: string;
  name: string;
  business: string;
  phone: string;
  email: string;
  what: string;
  how: string;
  capacity: string;
};

/** Books a website call. Returns the assigned rep, or an error the visitor can act on. */
export async function bookFromSite(b: SiteBooking): Promise<{ ok: true; at: string; rep: string } | { ok: false; error: string }> {
  const slots = await computeSlots();
  const want = new Date(b.start).getTime();
  const slot = slots.find((s) => s.at.getTime() === want);
  if (!slot) return { ok: false, error: "That time was just taken. Pick another one." };

  // Give it to the free rep with the fewest calls that day, so website calls spread across the team.
  const day = zonedParts(slot.at, EASTERN);
  const from = fromLocalInput(`${day.y}-${pad(day.m)}-${pad(day.d)}T00:00`, EASTERN)!;
  const dayCalls = await getCallsBetween(from, new Date(from.getTime() + 86400000));
  const load = (r: string) => dayCalls.filter((c) => c.call_rep === r).length;
  const rep = [...slot.reps].sort((a, z) => load(a) - load(z) || Math.random() - 0.5)[0];

  const id = "l_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const notes = [
    "Booked on viralize.ca",
    b.how && `How they get clients now: ${b.how}`,
    b.capacity && `New clients they could take on next month: ${b.capacity}`,
  ].filter(Boolean).join("\n");
  await sql`
    insert into leads (id, business, contact, phone, email, trade, source, rep, stage, how, text_notes, call_at, call_rep, call_len, created_by)
    values (${id}, ${b.business}, ${b.name}, ${b.phone}, ${b.email}, ${b.what}, ${"Website"}, ${"Website"}, ${"booked"}, ${sql.json([])},
            ${notes}, ${slot.at}, ${rep}, ${SITE_CALL_LEN}, ${"Website"})
  `;
  await sql`insert into activity (lead_id, text, by_rep) values (${id}, ${`Booked a ${SITE_CALL_LEN} min call on viralize.ca, assigned to ${rep}`}, ${"Website"})`;
  try {
    const { notifyCallBooked } = await import("./mail");
    await notifyCallBooked(id, "Website");
  } catch (e) {
    console.error("site booking email failed", e);
  }
  return { ok: true, at: slot.at.toISOString(), rep };
}
