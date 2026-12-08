import { sql, ensureSchema } from "./db";
import { fmtDateTime } from "./time";

export type MailSettings = {
  user: string; // the Gmail address emails come from
  pass: string; // Gmail app password
  emails: Record<string, string>; // rep -> email
  noAvail: string[]; // reps who don't get the Monday availability reminder
};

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

/** Email the rep taking the call (and the lead's owner if that's someone else). */
export async function notifyCallBooked(leadId: string, by: string, moved = false) {
  try {
    const l = (await sql`select * from leads where id = ${leadId}`)[0];
    if (!l || !l.call_at) return;
    const { emails } = await getMailSettings();
    const callRep = l.call_rep || l.rep;
    const to = new Set<string>();
    if (emails[callRep]) to.add(emails[callRep]);
    if (l.rep && l.rep !== callRep && l.rep !== by && emails[l.rep]) to.add(emails[l.rep]);
    if (!to.size) return;
    const who = l.business || l.contact || "a lead";
    const when = fmtDateTime(new Date(l.call_at));
    const tel = String(l.phone || "").replace(/[^\d+]/g, "");
    await sendMail(
      [...to],
      `${moved ? "Call moved" : "Call booked"}: ${who}, ${when}`,
      moved ? "A call got moved" : "You've got a call booked",
      [
        ["When", escapeHtml(`${when} (${l.call_len || 30} min)`)],
        ["With", escapeHtml(who + (l.contact && l.business ? ` (${l.contact})` : ""))],
        ["Phone", tel ? `<a href="tel:${tel}" style="color:#623cd8">${escapeHtml(l.phone)}</a>` : ""],
        ["Trade", escapeHtml(l.trade || "")],
        ["Taking it", escapeHtml(callRep || "")],
        ["Booked by", escapeHtml(by || "")],
        ["Notes", escapeHtml(l.text_notes || "")],
      ],
      { href: `${appUrl()}/lead/${l.id}`, label: "Open the lead" },
    );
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
  const sent: string[] = [];
  for (const r of reps) {
    if (cfg.noAvail.includes(r) || !cfg.emails[r]) continue;
    const at = updated[r] ? new Date(updated[r]).getTime() : 0;
    if (at > cutoff) continue;
    const res = await sendMail(
      cfg.emails[r],
      "Update your availability for this week",
      `Hey ${r}, update your availability`,
      [],
      { href: `${appUrl()}/availability/edit?rep=${encodeURIComponent(r)}`, label: "Update my availability" },
      "New week. Put in when you can take calls so the boys can book you. Takes 30 seconds. If nothing changed, just open it and hit Save.",
    );
    if (res.ok) sent.push(r);
  }
  await setKey("avail_reminder_last", week);
  return { sent, skipped: "" };
}
