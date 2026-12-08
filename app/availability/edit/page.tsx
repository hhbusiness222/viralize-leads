import Link from "next/link";
import Shell from "../../../components/Shell";
import { saveAvailability } from "../../actions";
import { getSettings } from "../../../lib/data";
import { currentRep } from "../../../lib/auth";
import { DAYS_LONG, getAvailability, repZone, toHHMM } from "../../../lib/availability";
import { tz } from "../../../lib/time";
import { zoneName } from "../../../lib/zones";

export const dynamic = "force-dynamic";

export default async function EditAvailability({ searchParams }: { searchParams: { rep?: string } }) {
  const settings = await getSettings();
  const me = currentRep();
  const rep = searchParams.rep || me || settings.reps[0];
  const zone = await repZone(rep);
  // Always edit in the rep's own clock, so Jaxson types Calgary times and Hunter can still fix it for him.
  const mine = (await getAvailability(zone)).filter((w) => w.rep === rep);

  return (
    <Shell times={rep === me} active="avail" title="Edit availability" reps={settings.reps} actions={<Link href="/availability" className="btn ghost sm">← Back</Link>}>
      <form method="get" className="toolbar">
        <select name="rep" defaultValue={rep}>
          {settings.reps.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button className="btn ghost sm" type="submit">Switch</button>
      </form>

      <form action={saveAvailability} className="panel" style={{ maxWidth: 640 }}>
        <input type="hidden" name="rep" value={rep} />
        <div className="ph">{rep}&apos;s weekly windows <span className="small">up to 3 per day, leave blank = off</span></div>
        <div className="pb" style={{ display: "grid", gap: 14 }}>
          <div className="note" style={{ background: "#f7f5ff", color: "var(--blue)", border: "1px solid #d9cffb", fontWeight: 600 }}>
            Enter times in {rep === me ? "your" : `${rep}'s`} time: <b>{zoneName(zone)}</b>.
            {rep !== me && zone !== tz() ? ` (You're on ${zoneName(tz())}, but type ${rep}'s own times here.)` : ""}
            {rep === me ? " Wrong? Change it in the bar at the top." : ""}
          </div>
          {DAYS_LONG.map((day, dow) => {
            const ws = mine.filter((w) => w.dow === dow);
            return (
              <div key={day} className="av-edit">
                <b>{day}</b>
                <div className="av-slots">
                  {[0, 1, 2].map((i) => (
                    <div className="av-slot" key={i}>
                      <input type="time" name={`d${dow}_${i}_s`} defaultValue={ws[i] ? toHHMM(ws[i].s) : ""} step={900} />
                      <span>to</span>
                      <input type="time" name={`d${dow}_${i}_e`} defaultValue={ws[i] ? toHHMM(ws[i].e) : ""} step={900} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="sticky-save"><button className="btn wide" type="submit">Save {rep}&apos;s availability</button></div>
        </div>
      </form>
    </Shell>
  );
}
