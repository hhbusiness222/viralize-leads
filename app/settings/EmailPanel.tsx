import { getMailSettings } from "../../lib/mail";
import { EASTERN, ZONES, zoneOption } from "../../lib/zones";
import { saveEmails, sendRemindersNow, sendTestEmail } from "../actions";

export default async function EmailPanel({ me, admin, reps, msg }: { me: string; admin: boolean; reps: string[]; msg: { mail?: string; why?: string; who?: string; bad?: string } }) {
  const cfg = await getMailSettings();
  const connected = !!(cfg.user && cfg.pass);
  const note =
    msg.mail === "saved" && msg.bad ? <div className="note err">Saved, except these aren&apos;t real email addresses: {msg.bad}. Fix and save again.</div> :
    msg.mail === "saved" ? <div className="note ok">Saved.</div> :
    msg.mail === "sent" ? <div className="note ok">Test email sent. Check your inbox (and spam the first time).</div> :
    msg.mail === "noemail" ? <div className="note err">Put your email in first, save, then send the test.</div> :
    msg.mail === "reminded" ? <div className="note ok">Availability reminders sent to: {msg.who}</div> :
    msg.mail === "fail" ? <div className="note err">Email didn&apos;t send. {/Invalid login|535|Username and Password/i.test(msg.why || "") ? "Gmail rejected the login. Double check the Gmail address and the 16-letter app password." : msg.why}</div> :
    null;

  return (
    <form className="panel" action={saveEmails} id="email" noValidate>
      <div className="ph">Email notifications</div>
      <div className="pb form">
        {note}
        <div className="small" style={{ lineHeight: 1.6 }}>
          You get an email when a call gets booked or moved for you, with the time in your own time zone.
          {admin ? " Every Monday at 9am, anyone who hasn't updated their availability in a week gets a reminder." : ""}
        </div>

        {admin ? (
          <>
            <div style={{ display: "grid", gap: 8 }}>
              {reps.map((r) => (
                <div key={r} className="email-row">
                  <b>{r}</b>
                  <input name={`email_${r}`} type="email" inputMode="email" autoCapitalize="none" defaultValue={cfg.emails[r] || ""} placeholder="their email" autoComplete="off" />
                  <input type="hidden" name={`was_email_${r}`} value={cfg.emails[r] || ""} />
                  <input type="hidden" name={`was_tz_${r}`} value={cfg.tz[r] || EASTERN} />
                  <select name={`tz_${r}`} defaultValue={cfg.tz[r] || EASTERN}>
                    {ZONES.map((z) => <option key={z.id} value={z.id}>{zoneOption(z.id)}</option>)}
                  </select>
                  <label className="chk"><input type="checkbox" name={`remind_${r}`} value="1" defaultChecked={!cfg.noAvail.includes(r)} /> Monday reminder</label>
                </div>
              ))}
            </div>

            <details className="vid-edit" open={!connected}>
              <summary className="small">{connected ? `Sending from ${cfg.user} (change)` : "Connect the Gmail it sends from"}</summary>
              <div className="form" style={{ marginTop: 8 }}>
                <div><label>Gmail address it sends from</label><input name="gmail_user" type="email" defaultValue={cfg.user} placeholder="viralize@gmail.com" autoComplete="off" /></div>
                <div>
                  <label>Gmail app password {connected && <span className="small">(saved, leave blank to keep)</span>}</label>
                  <input name="gmail_pass" type="password" placeholder="16 letters from Google" autoComplete="new-password" />
                </div>
                <div className="small" style={{ lineHeight: 1.6 }}>
                  Not your normal Gmail password. Get one here: <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" style={{ color: "var(--blue)", fontWeight: 600 }}>myaccount.google.com/apppasswords</a>.
                  Type any name (like &quot;Viralize app&quot;), hit Create, and paste the 16 letters here. If Google says it&apos;s not available, turn on 2-Step Verification first.
                </div>
              </div>
            </details>
          </>
        ) : (
          <>
            <div><label>My email</label><input name="my_email" type="email" inputMode="email" autoCapitalize="none" autoComplete="email" defaultValue={cfg.emails[me] || ""} placeholder="you@gmail.com" /></div>
            <div>
              <label>My time zone</label>
              <select name="my_tz" defaultValue={cfg.tz[me] || EASTERN}>
                {ZONES.map((z) => <option key={z.id} value={z.id}>{zoneOption(z.id)}</option>)}
              </select>
            </div>
          </>
        )}

        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <button className="btn" type="submit">Save</button>
          <button className="btn ghost" formAction={sendTestEmail} formNoValidate>Send me a test</button>
          {admin && connected && <button className="btn ghost" formAction={sendRemindersNow} formNoValidate>Send availability reminders now</button>}
        </div>
      </div>
    </form>
  );
}
