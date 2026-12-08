"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setMyTz } from "../app/actions";
import { ZONES, zoneAbbr, zoneFromPhone, zoneName, zoneOption } from "../lib/zones";

/**
 * Slim bar: which clock this page is in, with a dropdown to change it.
 * - Old logins with no zone cookie get synced to their saved zone once.
 * - If the phone itself is set to a different zone, it offers to switch (that's the "auto" part).
 */
export default function TzBar({ current, saved, hasCookie }: { current: string; saved: string; hasCookie: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const change = (v: string) => start(async () => { await setMyTz(v); router.refresh(); });

  useEffect(() => {
    if (!hasCookie && saved !== current) change(saved);
    try {
      setPhone(zoneFromPhone(Intl.DateTimeFormat().resolvedOptions().timeZone));
      setDismissed(sessionStorage.getItem("vz_tz_skip") === "1");
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const offer = phone && phone !== current && !dismissed && !pending;

  return (
    <>
      <div className="tzbar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        <span>Times shown in</span>
        <label className="tzpick">
          <b>{pending ? "Updating..." : <>{zoneName(current)} <em>({zoneAbbr(current)})</em></>}</b>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
          <select aria-label="My time zone" value={current} disabled={pending} onChange={(e) => change(e.target.value)}>
            {ZONES.map((z) => <option key={z.id} value={z.id}>{zoneOption(z.id)}</option>)}
          </select>
        </label>
      </div>
      {offer && (
        <div className="tzoffer">
          <span>Your phone is on <b>{zoneName(phone)} ({zoneAbbr(phone)})</b>. Switch the app to match?</span>
          <button type="button" className="btn sm" onClick={() => change(phone)}>Switch</button>
          <button type="button" className="btn ghost sm" onClick={() => { setDismissed(true); try { sessionStorage.setItem("vz_tz_skip", "1"); } catch {} }}>No</button>
        </div>
      )}
    </>
  );
}
