import { getCallsBetween } from "../../../lib/data";
import { readFeedToken } from "../../../lib/calfeed";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\;");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Lines over 75 octets must be folded per RFC 5545. */
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 73) { out.push(cur); cur = " " + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

export async function GET(req: Request, { params }: { params: { token: string } }) {
  const rep = readFeedToken(params.token);
  if (rep === null) return new Response("Not found", { status: 404 });

  const now = Date.now();
  const calls = await getCallsBetween(new Date(now - 60 * 86400000), new Date(now + 365 * 86400000), rep || undefined);
  const origin = new URL(req.url).origin;
  const name = rep ? `Viralize calls (${rep})` : "Viralize calls (team)";

  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Viralize//Leads//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(name)}`, "X-PUBLISHED-TTL:PT15M", "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
  ];
  for (const l of calls) {
    if (!l.call_at) continue;
    const start = new Date(l.call_at);
    const end = new Date(start.getTime() + (l.call_len || 30) * 60000);
    const who = l.business || l.contact || "Lead";
    const title = `Call: ${who}${l.contact && l.business ? ` (${l.contact})` : ""}${rep ? "" : ` · ${l.call_rep}`}`;
    const desc = [
      l.phone && `Phone: ${l.phone}`,
      l.trade && `Trade: ${l.trade}`,
      l.text_notes && `Notes: ${l.text_notes}`,
      `Open lead: ${origin}/lead/${l.id}`,
    ].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${l.id}@viralize-leads`,
      `DTSTAMP:${stamp(new Date(l.updated_at))}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(desc)}`,
      `URL:${origin}/lead/${l.id}`,
      ...(l.outcome ? [`STATUS:CONFIRMED`] : []),
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "TRIGGER:-PT10M", "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");

  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="viralize-calls.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
