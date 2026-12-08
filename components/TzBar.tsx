"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setMyTz } from "../app/actions";
import { ZONES, zoneName, zoneOption } from "../lib/zones";

/**
 * Slim bar that says which clock the times on this page are in, with a dropdown to change it.
 * `current` is what the page was drawn in; `saved` is the rep's saved zone. If this phone has
 * never been told (old login), it syncs once so Jaxson sees Calgary time without doing anything.
 */
export default function TzBar({ current, saved, hasCookie }: { current: string; saved: string; hasCookie: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!hasCookie && saved !== current) start(async () => { await setMyTz(saved); router.refresh(); });
  }, [hasCookie, saved, current, router]);

  return (
    <div className="tzbar">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
      <span>Times shown in</span>
      <label className="tzpick">
        <b>{pending ? "Updating..." : zoneName(current)}</b>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
        <select
          aria-label="My time zone"
          value={current}
          disabled={pending}
          onChange={(e) => { const v = e.target.value; start(async () => { await setMyTz(v); router.refresh(); }); }}
        >
          {ZONES.map((z) => <option key={z.id} value={z.id}>{zoneOption(z.id)}</option>)}
        </select>
      </label>
    </div>
  );
}
