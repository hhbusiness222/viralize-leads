import Link from "next/link";
import { currentRep } from "../lib/auth";
import { isAdmin } from "../lib/data";
import { cookies } from "next/headers";
import TzBar from "./TzBar";
import { tz, TZ_COOKIE } from "../lib/time";
import { isZone } from "../lib/zones";

const I = {
  opp: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/></svg>,
  contacts: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5c3 0 5.5 1.8 5.5 4.5"/></svg>,
  cal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  add: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>,
  sun: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>,
  chart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>,
  play: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/></svg>,
  globe: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  book: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 9h6M8 13h6"/></svg>,
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>,
};

export type Active = "opp" | "contacts" | "cal" | "add" | "settings" | "playbook" | "avail" | "today" | "stats" | "tz" | "tutorial" | "book" | "none";

export default async function Shell({ children, active, title, actions, reps, times }: { children: React.ReactNode; active: Active; title: string; actions?: React.ReactNode; reps?: string[]; times?: boolean }) {
  const rep = currentRep();
  const hasCookie = isZone(cookies().get(TZ_COOKIE)?.value);
  const saved = rep ? await (await import("../lib/availability")).repZone(rep) : tz();
  const nav = (
    <>
      <Link href="/today" className={active === "today" ? "active" : ""}>{I.sun}Today</Link>
      <Link href="/" className={active === "opp" ? "active" : ""}>{I.opp}Opportunities</Link>
      <Link href="/contacts" className={active === "contacts" ? "active" : ""}>{I.contacts}Contacts</Link>
      <Link href="/book" className={active === "book" ? "active" : ""}>{I.play}Book a call</Link>
      <Link href="/calendar" className={active === "cal" ? "active" : ""}>{I.cal}Calendar</Link>
      <Link href="/availability" className={active === "avail" ? "active" : ""}>{I.clock}Availability</Link>
      <Link href="/new" className={active === "add" ? "active" : ""}>{I.add}Add lead</Link>
      <Link href="/playbook" className={active === "playbook" ? "active" : ""}>{I.book}Playbook</Link>
      <Link href="/tutorial" className={active === "tutorial" ? "active" : ""}>{I.play}How to use</Link>
      <Link href="/timezones" className={active === "tz" ? "active" : ""}>{I.globe}Time zones</Link>
      {isAdmin(rep) && <Link href="/stats" className={active === "stats" ? "active" : ""}>{I.chart}Stats</Link>}
      <Link href="/settings" className={active === "settings" ? "active" : ""}>{I.settings}Settings</Link>
    </>
  );
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo"><span className="wordmark"><b>V</b>iralize</span></div>
        <div className="sec">Sub-account</div>
        {nav}
        <div className="foot"><b>{rep || "No name picked"}</b>Logged in</div>
      </aside>
      <div className="main">
        <div className="topbar">
          <h1>{title}</h1>
          <div className="grow" />
          {actions}
          <Link href="/settings" className="avatar" title={rep || "Pick your name"} style={{ background: colorFor(rep, reps) }}>
            {rep ? initials(rep) : "?"}
          </Link>
        </div>
        {(times || !hasCookie) && rep && <TzBar current={tz()} saved={saved} hasCookie={hasCookie} />}
        <div className="content">{children}</div>
      </div>
      <nav className="bottomnav">
        <Link href="/today" className={active === "today" || active === "stats" ? "active" : ""}>{I.sun}Today</Link>
        <Link href="/" className={active === "opp" || active === "contacts" ? "active" : ""}>{I.opp}Pipeline</Link>
        <Link href="/new" className="add"><span className="ico">{I.add}</span>Add</Link>
        <Link href="/book" className={active === "book" ? "active" : ""}>{I.clock}Book</Link>
        <Link href="/calendar" className={active === "cal" || active === "avail" ? "active" : ""}>{I.cal}Calendar</Link>
      </nav>
    </div>
  );
}

export function initials(s: string) {
  const p = s.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
}
export const PALETTE = ["#623cd8", "#155eef", "#17b26a", "#f79009", "#e5484d", "#0ea5e9", "#d946ef", "#0d9488", "#a16207", "#64748b"];
/** Each rep gets a fixed color by their position in the team list; unknown names fall back to a hash. */
// Each known rep keeps his colour no matter where he sits in the list.
const FIXED: Record<string, string> = {
  Hunter: "#623cd8", Jamal: "#e5484d", Jaxson: "#17b26a", Cameron: "#f79009",
  Marcus: "#64748b", Headsick: "#0ea5e9", Sebastian: "#d946ef",
};
export function colorFor(s: string, reps?: string[]) {
  if (!s) return "#c9d0dd";
  if (FIXED[s]) return FIXED[s];
  if (reps) {
    const i = reps.indexOf(s);
    if (i >= 0) return PALETTE[i % PALETTE.length];
  }
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
