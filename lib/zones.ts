// Time zones, with our own offset rules so we don't depend on how fresh the server's or the
// phone's time zone database is. 2026 changed a lot in Canada:
//   - BC: permanent Pacific time (PCT, UTC-7) since Mar 8 2026
//   - Alberta: permanent Alberta Time (ABT, UTC-6) since Nov 1 2026
//   - Manitoba: permanent Manitoba Standard Time (MBT, UTC-5) since Nov 1 2026
//   - Yukon (UTC-7) and Saskatchewan (UTC-6) were already fixed
// The US, Ontario, Quebec and Atlantic Canada still switch: 2nd Sunday of March to 1st Sunday of November.
// Safe to import from client components.

export const EASTERN = "America/Toronto";

type Rule = { base: number; dst: boolean; std: string; day?: string };
// base = standard offset from UTC in minutes
export const RULES: Record<string, Rule> = {
  "America/St_Johns": { base: -210, dst: true, std: "NST", day: "NDT" },
  "America/Halifax": { base: -240, dst: true, std: "AST", day: "ADT" },
  "America/Toronto": { base: -300, dst: true, std: "EST", day: "EDT" },
  "America/New_York": { base: -300, dst: true, std: "EST", day: "EDT" },
  "America/Winnipeg": { base: -300, dst: false, std: "MBT" },
  "America/Chicago": { base: -360, dst: true, std: "CST", day: "CDT" },
  "America/Regina": { base: -360, dst: false, std: "CST" },
  "America/Edmonton": { base: -360, dst: false, std: "ABT" },
  "America/Denver": { base: -420, dst: true, std: "MST", day: "MDT" },
  "America/Phoenix": { base: -420, dst: false, std: "MST" },
  "America/Whitehorse": { base: -420, dst: false, std: "MST" },
  "America/Vancouver": { base: -420, dst: false, std: "PCT" },
  "America/Los_Angeles": { base: -480, dst: true, std: "PST", day: "PDT" },
  "America/Anchorage": { base: -540, dst: true, std: "AKST", day: "AKDT" },
  "Pacific/Honolulu": { base: -600, dst: false, std: "HST" },
};

/** Zones a rep can pick for himself. */
export const ZONES: { id: string; city: string }[] = [
  { id: "America/Toronto", city: "Ottawa" },
  { id: "America/Edmonton", city: "Calgary" },
  { id: "America/Winnipeg", city: "Winnipeg" },
  { id: "America/Regina", city: "Regina" },
  { id: "America/Vancouver", city: "Vancouver" },
  { id: "America/Halifax", city: "Halifax" },
];

// Phone time zone IDs we can map onto the list above (for "your phone says...").
const ALIASES: Record<string, string> = {
  "America/Toronto": "America/Toronto", "America/Montreal": "America/Toronto", "America/Nipigon": "America/Toronto",
  "America/Thunder_Bay": "America/Toronto", "America/Iqaluit": "America/Toronto", "America/New_York": "America/Toronto",
  "America/Detroit": "America/Toronto", "America/Edmonton": "America/Edmonton", "America/Yellowknife": "America/Edmonton",
  "America/Winnipeg": "America/Winnipeg", "America/Regina": "America/Regina", "America/Swift_Current": "America/Regina",
  "America/Vancouver": "America/Vancouver", "America/Halifax": "America/Halifax", "America/Moncton": "America/Halifax",
  "America/Glace_Bay": "America/Halifax",
};
export const zoneFromPhone = (id: string) => ALIASES[id] || "";

export const isZone = (z: string | undefined | null): z is string => !!z && ZONES.some((x) => x.id === z);

/** Second Sunday of March / first Sunday of November, as a UTC day number. */
function nthSunday(y: number, month: number, n: number) {
  const first = new Date(Date.UTC(y, month, 1)).getUTCDay();
  return 1 + ((7 - first) % 7) + (n - 1) * 7;
}

/** Is the zone on daylight time at this instant (US/Canada rule, switch at 2am local)? */
function inDst(rule: Rule, at: Date) {
  if (!rule.dst) return false;
  const y = at.getUTCFullYear();
  const start = Date.UTC(y, 2, nthSunday(y, 2, 2), 2) - rule.base * 60000; // 2am standard
  const end = Date.UTC(y, 10, nthSunday(y, 10, 1), 2) - (rule.base + 60) * 60000; // 2am daylight
  const t = at.getTime();
  return t >= start && t < end;
}

/** Minutes ahead of UTC at this instant (Toronto in winter = -300). */
export function offsetMin(tz: string, at: Date = new Date()) {
  const r = RULES[tz];
  if (!r) return -300;
  return r.base + (inDst(r, at) ? 60 : 0);
}

/** "EST", "ABT", "MBT"... for this instant. */
export function zoneAbbr(tz: string, at: Date = new Date()) {
  const r = RULES[tz];
  if (!r) return "";
  return inDst(r, at) ? r.day || r.std : r.std;
}

/** "UTC-6" */
export function utcLabel(off: number) {
  const sign = off < 0 ? "−" : "+";
  const a = Math.abs(off), h = Math.floor(a / 60), m = a % 60;
  return `UTC${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
}

/** "Calgary time" */
export const zoneName = (tz: string) => `${ZONES.find((z) => z.id === tz)?.city || "Ottawa"} time`;

/** "Calgary time (ABT)" */
export const zoneShort = (tz: string, at?: Date) => `${zoneName(tz)} (${zoneAbbr(tz, at)})`;

/** Dropdown label: "Calgary time (ABT, UTC−6)" */
export const zoneOption = (tz: string, at?: Date) => `${zoneName(tz)} (${zoneAbbr(tz, at)}, ${utcLabel(offsetMin(tz, at))})`;

/** Wall-clock parts of an instant in a zone, without relying on the device's time zone database. */
export function partsIn(tz: string, at: Date) {
  const d = new Date(at.getTime() + offsetMin(tz, at) * 60000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), shifted: d };
}

/** Format an instant in a zone. opts are Intl options (timeZone is handled here). */
export function formatIn(tz: string, at: Date, opts: Intl.DateTimeFormatOptions, locale = "en-CA") {
  return new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }).format(partsIn(tz, at).shifted);
}
