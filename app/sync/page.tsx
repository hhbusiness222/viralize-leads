import { headers } from "next/headers";
import Shell from "../../components/Shell";
import CopyButton from "../../components/CopyButton";
import { getSettings, isAdmin } from "../../lib/data";
import { currentRep } from "../../lib/auth";
import { feedToken } from "../../lib/calfeed";

export const dynamic = "force-dynamic";

function Feed({ label, url, main }: { label: string; url: string; main?: boolean }) {
  const host = url.replace(/^https?:\/\//, "");
  const webcal = `webcal://${host}`;
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  return (
    <div className="panel" style={{ marginBottom: 14 }}>
      <div className="ph">{label}</div>
      <div className="pb" style={{ display: "grid", gap: 10 }}>
        <a className={main ? "btn wide" : "btn ghost wide"} href={webcal}>Add to iPhone / Mac calendar</a>
        <a className="btn ghost wide" href={google} target="_blank" rel="noreferrer">Add to Google Calendar</a>
        <div className="row" style={{ gap: 8 }}>
          <input readOnly value={url} style={{ flex: 1, minWidth: 0, fontSize: 12 }} />
          <CopyButton text={url} />
        </div>
      </div>
    </div>
  );
}

export default async function Sync() {
  const me = currentRep();
  const settings = await getSettings();
  const h = headers();
  const origin = `${h.get("x-forwarded-proto") || "https"}://${h.get("x-forwarded-host") || h.get("host")}`;
  const mine = `${origin}/cal/${feedToken(me)}.ics`;
  const team = `${origin}/cal/${feedToken(null)}.ics`;

  return (
    <Shell active="cal" title="Phone calendar" reps={settings.reps}>
      <div className="small" style={{ marginBottom: 14, lineHeight: 1.6 }}>
        Puts your booked calls into your phone&apos;s calendar. Book, move or cancel a call in here and your phone updates on its own.
        It only goes one way, so still book and move calls in this app, not in your phone.
      </div>

      <Feed label={`My calls (${me})`} url={mine} main />
      {isAdmin(me) && <Feed label="Whole team's calls (only you and Jamal see this)" url={team} />}

      <div className="panel">
        <div className="ph">iPhone: how it works</div>
        <div className="pb small" style={{ lineHeight: 1.7 }}>
          1. Tap <b>Add to iPhone / Mac calendar</b>, then <b>Subscribe</b>.<br />
          2. To make it update faster: Settings app → Calendar → Accounts → Subscribed Calendars → Viralize calls → Fetch every 15 minutes. (On newer iPhones: Settings → Apps → Calendar → Calendar Accounts.)<br />
          3. You get a reminder 10 min before each call. If you don&apos;t, turn off &quot;Remove Alerts&quot; on that same screen.<br />
          Don&apos;t share your link. Anyone with it can see your calls.
        </div>
      </div>
    </Shell>
  );
}
