import Shell from "../../components/Shell";
import { getSettings } from "../../lib/data";

export const dynamic = "force-dynamic";

export default async function Tutorial() {
  const settings = await getSettings();
  return (
    <Shell active="tutorial" title="How to use the CRM" reps={settings.reps}>
      <div className="small" style={{ marginBottom: 12, lineHeight: 1.6 }}>
        Watch this once. It works the same on your phone and on a computer.
      </div>
      <div className="vid vid-wide" style={{ maxWidth: 1100 }}>
        <video src="/crm-tutorial.mp4" poster="/crm-tutorial.jpg" controls playsInline preload="metadata" />
      </div>
      <a className="btn ghost sm" href="/crm-tutorial.mp4" target="_blank" rel="noreferrer" style={{ marginTop: 12, display: "inline-flex" }}>Open full screen</a>
    </Shell>
  );
}
