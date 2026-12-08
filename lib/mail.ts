import { sql, ensureSchema } from "./db";
import { fmtDateTime } from "./time";

export type MailSettings = {
  user: string; // the Gmail address emails come from
  pass: string; // Gmail app password
  emails: Record<string, string>; // rep -> email
  noAvail: string[]; // reps who don't get the Monday availability reminder
  tz: Record<string, string>; // rep -> IANA time zone (default Eastern)
};

export const EASTERN = "America/Toronto";
export const ZONES: { id: string; label: string }[] = [
  { id: "America/Toronto", label: "Eastern (Ottawa)" },
  { id: "America/Winnipeg", label: "Central (Winnipeg)" },
  { id: "America/Edmonton", label: "Alberta (Calgary)" },
  { id: "America/Vancouver", label: "Pacific (Vancouver)" },
  { id: "America/Halifax", label: "Atlantic (Halifax)" },
];
const ABBR: Record<string, string> = { "America/Toronto": "ET", "America/Winnipeg": "CT", "America/Edmonton": "Calgary time", "America/Vancouver": "PT", "America/Halifax": "AT" };

/** "Tue, Dec 9 at 1:00 PM MT" */
export function whenIn(d: Date, tz: string, withDay = true) {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);
  return `${withDay ? day + " at " : ""}${time} ${ABBR[tz] || tz}`;
}

async function getKey<T>(key: string, fallback: T): Promise<T> {
  const r = await sql`select value from settings where key = ${key}`;
  return (r[0]?.value as T) ?? fallback;
}

export async function setKey(key: string, value: unknown) {
  await sql`insert into settings (key, value) values (${key}, ${sql.json(value as any)})
            on conflict (key) do update set value = excluded.value`;
}

export async function getMailSettings(): Promise<MailSettings> {
  await ensureSchema();
  const gmail = await getKey<{ user?: string; pass?: string }>("gmail", {});
  return {
    user: process.env.GMAIL_USER || gmail.user || "",
    pass: process.env.GMAIL_APP_PASSWORD || gmail.pass || "",
    emails: await getKey<Record<string, string>>("emails", {}),
    noAvail: await getKey<string[]>("no_avail_reminder", ["Marcus"]),
    tz: await getKey<Record<string, string>>("rep_tz", { Jaxson: "America/Edmonton" }),
  };
}

export const appUrl = () => process.env.APP_URL || "https://viralize-leads.vercel.app";

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** Wraps content in a simple branded email layout. */
function layout(title: string, body: string, button?: { href: string; label: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f4f2fb;font-family:Inter,Arial,sans-serif;color:#101828">
  <div style="max-width:520px;margin:0 auto;padding:24px 16px">
    <div style="font-family:Georgia,serif;font-weight:700;letter-spacing:2px;color:#623cd8;font-size:18px;margin-bottom:14px">VIRALIZE</div>
    <div style="background:#fff;border-radius:12px;padding:22px;border:1px solid #e4e7ec">
      <div style="font-size:20px;font-weight:700;margin-bottom:12px">${escapeHtml(title)}</div>
      ${body}
      ${button ? `<a href="${button.href}" style="display:inline-block;margin-top:18px;background:#623cd8;color:#fff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:8px">${escapeHtml(button.label)}</a>` : ""}
    </div>
  </div></body></html>`;
}

/** Sends one email. Never throws: a broken email setup must not break booking a call. */
export async function sendMail(to: string | string[], subject: string, title: string, rows: [string, string][], button?: { href: string; label: string }, intro = "") {
  const list = (Array.isArray(to) ? to : [to]).map((x) => x.trim()).filter((x) => /.+@.+\..+/.test(x));
  if (!list.length) return { ok: false, error: "No email address" };
  const cfg = await getMailSettings();
  if (!cfg.user || !cfg.pass) return { ok: false, error: "Gmail isn't connected yet" };
  const table = rows.filter(([, v]) => v).map(([k, v]) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#667085;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;font-size:15px;font-weight:600">${v}</td></tr>`).join("");
  const html = layout(title, `${intro ? `<div style="font-size:15px;line-height:1.5;margin-bottom:10px">${intro}</div>` : ""}${table ? `<table style="border-collapse:collapse">${table}</table>` : ""}`, button);
  const text = [title, intro.replace(/<[^>]+>/g, ""), ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v.replace(/<[^>]+>/g, "")}`), button ? `${button.label}: ${button.href}` : ""].filter(Boolean).join("\n");
  try {
    const nodemailer = (await import("nodemailer")).default;
    const auth = { user: cfg.user, pass: cfg.pass.replace(/\s+/g, "") };
    const t = process.env.SMTP_HOST
      ? nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: false, auth, tls: { rejectUnauthorized: false } })
      : nodemailer.createTransport({ service: "gmail", auth });
    await Promise.race([
      t.sendMail({ from: `"Viralize Leads" <${cfg.user}>`, to: list.join(", "), subject, html, text }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("Timed out")), 9000)),
    ]);
    return { ok: true as const };
  } catch (e: any) {
    console.error("sendMail failed", e?.message || e);
    return { ok: false as const, error: String(e?.message || e) };
  }
}

/** Email the rep taking the call (and the lead's owner if that's someone else), each in his own time zone. */
export async function notifyCallBooked(leadId: string, by: string, moved = false) {
  try {
    const l = (await sql`select * from leads where id = ${leadId}`)[0];
    if (!l || !l.call_at) return;
    const { emails, tz } = await getMailSettings();
    const callRep = l.call_rep || l.rep;
    const people = [callRep];
    if (l.rep && l.rep !== callRep && l.rep !== by) people.push(l.rep);
    const at = new Date(l.call_at);
    const name = l.contact || l.business || "a lead";
    const biz = l.business && l.contact ? l.business : "";
    const tel = String(l.phone || "").replace(/[^\d+]/g, "");
    for (const person of people) {
      if (!emails[person]) continue;
      const zone = tz[person] || EASTERN;
      const local = whenIn(at, zone);
      const when = zone === EASTERN ? local : `${local} (${whenIn(at, EASTERN, false)})`;
      const mine = person === callRep;
      await sendMail(
        emails[person],
        `${moved ? "Call moved" : "Call booked"}: ${name}${biz ? ` (${biz})` : ""}, ${local}`,
        mine ? `${moved ? "Your call got moved" : "You've got a call"} with ${name}` : `${callRep} has a call with your lead ${name}`,
        [
          ["Time", `<span style="font-size:17px">${escapeHtml(when)}</span>`],
          ["Length", `${l.call_len || 30} min`],
          ["Name", escapeHtml(l.contact || "")],
          ["Business", escapeHtml(l.business || "")],
          ["Phone", tel ? `<a href="tel:${tel}" style="color:#623cd8">${escapeHtml(l.phone)}</a>` : `<span style="color:#98a2b3">not entered</span>`],
          ["Email", l.email ? `<a href="mailto:${escapeHtml(l.email)}" style="color:#623cd8">${escapeHtml(l.email)}</a>` : `<span style="color:#98a2b3">not entered</span>`],
          ["Trade", escapeHtml(l.trade || "")],
          ["On the call", escapeHtml(callRep || "")],
          ["Booked by", escapeHtml(by || "")],
          ["Notes", escapeHtml(l.text_notes || "")],
        ],
        { href: `${appUrl()}/lead/${l.id}`, label: "Open the lead" },
      );
    }
  } catch (e) {
    console.error("notifyCallBooked failed", e);
  }
}

/** Monday morning: nudge reps who haven't saved their availability in the last 6 days. */
export async function sendAvailabilityReminders(force = false) {
  await ensureSchema();
  const { todayKey } = await import("./time");
  const week = todayKey();
  if (!force) {
    const last = await getKey<string>("avail_reminder_last", "");
    if (last === week) return { sent: [] as string[], skipped: "already sent today" };
  }
  const cfg = await getMailSettings();
  const { reps } = await (await import("./data")).getSettings();
  const updated = await getKey<Record<string, string>>("avail_updated", {});
  const cutoff = Date.now() - 6 * 86400000;
  const { getAvailability, DAYS_LONG, fmtMin } = await import("./availability");
  const all = await getAvailability();
  const sent: string[] = [];
  for (const r of reps) {
    if (cfg.noAvail.includes(r) || !cfg.emails[r]) continue;
    const at = updated[r] ? new Date(updated[r]).getTime() : 0;
    if (at > cutoff) continue;
    const mine = all.filter((w) => w.rep === r);
    const rows: [string, string][] = DAYS_LONG.map((d, i) => {
      const ws = mine.filter((w) => w.dow === i).map((w) => `${fmtMin(w.s)} to ${fmtMin(w.e)}`);
      return [d, ws.length ? escapeHtml(ws.join(", ")) : `<span style="color:#98a2b3">off</span>`];
    });
    const zoneNote = (cfg.tz[r] || EASTERN) !== EASTERN ? " Times in the app are Eastern (Ottawa) time." : "";
    const res = await sendMail(
      cfg.emails[r],
      "Put in your availability for this week",
      `${r}, put in your availability for this week`,
      rows,
      { href: `${appUrl()}/availability/edit?rep=${encodeURIComponent(r)}`, label: "Update my availability" },
      `New week. Put in when you can take calls so the boys can book you. Here's what you've got in there right now.${zoneNote} If it's still right, open it and hit Save so we know it's current.`,
    );
    if (res.ok) sent.push(r);
  }
  await setKey("avail_reminder_last", week);
  return { sent, skipped: "" };
}
