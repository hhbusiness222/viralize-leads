import Shell from "../../components/Shell";
import TimezoneMap from "../../components/TimezoneMap";
import { getSettings } from "../../lib/data";
import { tz } from "../../lib/time";

export const dynamic = "force-dynamic";

export default async function TimeZones() {
  const settings = await getSettings();
  return (
    <Shell times active="tz" title="Time zones" reps={settings.reps}>
      <div className="small" style={{ marginBottom: 12, lineHeight: 1.6 }}>
        Before you text or book, check their time. Don&apos;t text before 8am or after 8pm <b>their</b> time.
        The app shows bookings in your zone, so convert what they say: &quot;2pm Calgary&quot; is 3pm Ottawa.
      </div>
      <TimezoneMap viewer={tz()} />
    </Shell>
  );
}
