import Shell from "../../components/Shell";
import PlaybookBody from "../../components/PlaybookBody";
import CopyButton from "../../components/CopyButton";
import TimezoneMap from "../../components/TimezoneMap";
import { tz } from "../../lib/time";
import { getSettings, isAdmin } from "../../lib/data";
import { currentRep } from "../../lib/auth";
import { getVideo, embedUrl } from "../../lib/video";
import { saveVideo } from "../actions";
import { FLOW, OBJECTIONS } from "../../lib/playbook";

export const dynamic = "force-dynamic";

export default async function Playbook() {
  const [settings, video] = await Promise.all([getSettings(), getVideo()]);
  const admin = isAdmin(currentRep());
  const embed = video ? embedUrl(video.url) : null;
  const isFile = !!embed && /\.(mp4|mov|webm)(\?|$)/i.test(embed);
  return (
    <Shell active="playbook" title="Playbook" reps={settings.reps}>
      <div className="goal-banner">
        <div className="gb-k">The goal</div>
        <div className="gb-v">Book the call. That&apos;s it.</div>
        <div className="small" style={{ color: "#e6defc" }}>We don&apos;t sell in text. Every message is a step toward a 15 min call.</div>
      </div>


      {(video || admin) && (
        <details className="pb" open>
          <summary>Training video <span className="small">what Viralize is and what we sell</span></summary>
          <div className="pb-body">
            {video && (
              <>
                <div className="small" style={{ fontWeight: 700, color: "var(--ink)" }}>{video.title}</div>
                {embed ? (
                  <div className="vid">
                    {isFile ? <video src={embed} controls playsInline preload="metadata" poster={embed === "/training.mp4" ? "/training.jpg" : undefined} />
                      : <iframe src={embed} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />}
                  </div>
                ) : null}
                <a className="btn ghost sm" href={video.url} target="_blank" rel="noreferrer" style={{ alignSelf: "flex-start" }}>
                  {embed ? "Open full screen" : "Watch the video"}
                </a>
              </>
            )}
            {admin && (
              <details className="vid-edit">
                <summary className="small">{video ? "Change video (only you and Jamal see this)" : "Add the training video (only you and Jamal see this)"}</summary>
                <form action={saveVideo} className="form" style={{ marginTop: 8 }}>
                  <div><label>Video link</label><input name="url" defaultValue={video?.url || ""} placeholder="YouTube, Loom, Google Drive or Vimeo link" /></div>
                  <div><label>Title</label><input name="title" defaultValue={video?.title || "What Viralize is and what we sell"} /></div>
                  <div className="small">Google Drive: set sharing to &quot;Anyone with the link&quot;. YouTube: unlisted is fine. Leave the link blank and save to go back to the uploaded video.</div>
                  <button className="btn" type="submit">Save video</button>
                </form>
              </details>
            )}
          </div>
        </details>
      )}

      <details className="pb" open>
        <summary>How to make the Facebook posts <span className="small">where the leads come from</span></summary>
        <div className="pb-body">
          <div className="fb-wrap">
            <div className="vid vid-tall">
              <video src="/fb-posts.mp4" poster="/fb-posts.jpg" controls playsInline preload="metadata" />
            </div>
            <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
              <ol className="fb-steps">
                <li>Facebook app → <b>Groups</b>. Open a business or contractor group you&apos;re in.</li>
                <li>Tap <b>Write something</b> and post this:</li>
              </ol>
              <div className="script-h">
                <div className="bubble" style={{ flex: 1, marginTop: 0 }}>Anyone interested in new clients, drop your number or business card</div>
                <CopyButton text="Anyone interested in new clients, drop your number or business card" />
              </div>
              <ol className="fb-steps" start={3}>
                <li>Tap the colour button and pick a <b>background</b> so it stands out.</li>
                <li>Tap <b>Add groups</b> and tick up to <b>10 groups</b> (contractor, small business, trades). Hit <b>Save</b>.</li>
                <li>Hit <b>Post</b>. It goes to all of them at once.</li>
              </ol>
              <div className="note" style={{ background: "#fff4e5", color: "#b54708", border: "1px solid #fedf89", fontWeight: 700 }}>
                Check your Facebook notifications to see who&apos;s commenting. Every comment is a lead: text them and add them here.
              </div>
            </div>
          </div>
        </div>
      </details>

      <details className="pb" open>
        <summary>Time zones <span className="small">what time is it for the contractor?</span></summary>
        <div className="pb-body">
          <div className="small" style={{ marginBottom: 10, lineHeight: 1.6 }}>
            Before you text or book, check their time. Don&apos;t text before 8am or after 8pm <b>their</b> time.
            When you book, the app shows times in your zone, so convert what they say: &quot;2pm Calgary&quot; is 3pm Ottawa.
          </div>
          <TimezoneMap viewer={tz()} />
        </div>
      </details>

      <PlaybookBody flow={FLOW} objections={OBJECTIONS} />
    </Shell>
  );
}
