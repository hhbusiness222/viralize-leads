// Time zones the team can pick. Safe to import from client components.
export const EASTERN = "America/Toronto";

export const ZONES: { id: string; city: string; region: string }[] = [
  { id: "America/Toronto", city: "Ottawa", region: "Eastern" },
  { id: "America/Edmonton", city: "Calgary", region: "Alberta" },
  { id: "America/Winnipeg", city: "Winnipeg", region: "Central" },
  { id: "America/Vancouver", city: "Vancouver", region: "Pacific" },
  { id: "America/Halifax", city: "Halifax", region: "Atlantic" },
];

export const isZone = (z: string | undefined | null): z is string => !!z && ZONES.some((x) => x.id === z);

/** "Calgary time" */
export const zoneName = (tz: string) => `${ZONES.find((z) => z.id === tz)?.city || "Ottawa"} time`;

/** Dropdown label: "Calgary time (Alberta)" */
export const zoneOption = (tz: string) => {
  const z = ZONES.find((x) => x.id === tz);
  return z ? `${z.city} time (${z.region})` : tz;
};

/** Minutes the zone is ahead of UTC at a given instant (e.g. Toronto in winter = -300). */
export function offsetMin(tz: string, at: Date = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(at);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
  return Math.round((asUtc - Math.floor(at.getTime() / 60000) * 60000) / 60000);
}
