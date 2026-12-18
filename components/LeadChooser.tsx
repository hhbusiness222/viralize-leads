"use client";
import { useMemo, useState } from "react";

type L = { id: string; business: string; contact: string; phone: string; rep: string; stage: string; when: string };

/** Search box plus a tap list of leads. The chosen lead id is posted as "id". */
export default function LeadChooser({ leads, initial }: { leads: L[]; initial?: string }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(initial || "");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const digits = t.replace(/\D/g, "");
    const list = t
      ? leads.filter((l) => `${l.business} ${l.contact} ${l.rep}`.toLowerCase().includes(t) || (digits.length >= 3 && l.phone.replace(/\D/g, "").includes(digits)))
      : leads;
    return list.slice(0, 60);
  }, [q, leads]);
  const chosen = leads.find((l) => l.id === sel);
  return (
    <div>
      <input type="text" name="id" value={sel} onChange={() => {}} required tabIndex={-1} aria-hidden style={{ position: "absolute", opacity: 0, height: 0, width: 0, pointerEvents: "none" }} />
      {chosen && (
        <div className="sheet-call" style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Booking <b>{chosen.business || chosen.contact}</b>{chosen.contact && chosen.business ? ` (${chosen.contact})` : ""}</span>
          <button type="button" className="linkbtn" onClick={() => setSel("")}>Change</button>
        </div>
      )}
      {!chosen && (
        <>
          <input type="search" placeholder="Search name, business or phone" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          <div style={{ marginTop: 8, maxHeight: 280, overflowY: "auto", border: "1px solid var(--line2)", borderRadius: 10 }}>
            {shown.length === 0 && <div className="small" style={{ padding: 12 }}>No match. Use "Add a new lead" below.</div>}
            {shown.map((l) => (
              <button type="button" key={l.id} onClick={() => setSel(l.id)}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: 0, borderBottom: "1px solid var(--line2)", cursor: "pointer", font: "inherit", color: "inherit" }}>
                <b>{l.business || l.contact}</b>{l.contact && l.business ? <span className="small"> · {l.contact}</span> : null}
                <div className="small">{l.phone}{l.rep ? ` · ${l.rep}` : ""} · {l.stage}{l.when ? ` · ${l.when}` : ""}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
