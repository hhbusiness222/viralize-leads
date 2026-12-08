"use client";

import { useEffect, useMemo, useState } from "react";
import geo from "../lib/tzmap-geo.json";
import { GROUPS, PLACES, type ZoneKey } from "../lib/tzmap-zones";
import { formatIn, offsetMin, partsIn, utcLabel, zoneAbbr, zoneName } from "../lib/zones";
import { CITIES } from "../lib/tzcities";

const SHORT: Record<string, string> = { NL: "Newfoundland", PE: "PEI", NT: "N.W.T.", DC: "" };
type Sub = { id: string; d: string; x: number; y: number; bw: number; bh: number };

/** Full name if it fits inside the shape, otherwise the 2-letter code. */
function label(s: Sub): { lines: string[]; size: number } {
  const name = SHORT[s.id] ?? PLACES[s.id]?.name ?? s.id;
  if (!name) return { lines: [], size: 0 };
  const words = name.split(" ");
  const two = words.length > 1 && s.bh > 34 ? [words.slice(0, Math.ceil(words.length / 2)).join(" "), words.slice(Math.ceil(words.length / 2)).join(" ")] : [name];
  const longest = Math.max(...two.map((w) => w.length));
  const size = Math.min(14, (s.bw * 0.82) / (longest * 0.62));
  if (size >= 8.5) return { lines: two, size };
  return { lines: [s.id], size: Math.max(8, Math.min(11, s.bw / 2.2)) };
}

type Hit = { key: string; title: string; sub: string; tz: string; state: string };
function search(q: string): Hit[] {
  const t = q.trim().toLowerCase();
  if (t.length < 2) return [];
  const out: Hit[] = [];
  for (const [id, p] of Object.entries(PLACES)) {
    if (p.name.toLowerCase().startsWith(t) || id.toLowerCase() === t) out.push({ key: id, title: p.name, sub: "", tz: p.tz, state: id });
  }
  for (const c of CITIES) {
    if (c.name.toLowerCase().startsWith(t)) out.push({ key: c.name + c.region, title: c.name, sub: PLACES[c.region]?.name || c.region, tz: c.tz, state: c.region });
  }
  for (const c of CITIES) {
    const n = c.name.toLowerCase();
    if (!n.startsWith(t) && n.includes(t)) out.push({ key: c.name + c.region, title: c.name, sub: PLACES[c.region]?.name || c.region, tz: c.tz, state: c.region });
  }
  return out.slice(0, 7);
}

const SMALL = new Set(["DC", "RI", "DE"]);
const TINY = new Set(["CT", "NJ", "MD", "MA", "VT", "NH", "PE"]);
const groupOf = (k: ZoneKey) => GROUPS.find((g) => g.key === k)!;

function diffText(theirs: number, mine: number) {
  const d = (theirs - mine) / 60;
  if (d === 0) return "same time as you";
  const n = Math.abs(d);
  const hrs = `${n % 1 ? n.toFixed(1) : n} hr${n === 1 ? "" : "s"}`;
  return d < 0 ? `${hrs} behind you` : `${hrs} ahead of you`;
}

export default function TimezoneMap({ viewer }: { viewer: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const [sel, setSel] = useState<string>("");
  const [layers, setLayers] = useState({ zones: true, lines: true, names: true });
  const [zoom, setZoom] = useState(false);
  const [q, setQ] = useState("");
  const [hit, setHit] = useState<Hit | null>(null);
  const hits = useMemo(() => search(q), [q]);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const at = now || new Date("2026-12-15T17:00:00Z");
  const mine = offsetMin(viewer, at);
  const outOfSeason = at.getTime() >= Date.UTC(2027, 2, 14, 7);

  const place = sel ? PLACES[sel] : null;
  const subs = geo.subs as Sub[];
  const time = (tz: string) => formatIn(tz, at, { hour: "numeric", minute: "2-digit" });

  const fill = (id: string) => {
    const p = PLACES[id];
    if (!p || !layers.zones) return "#eef0f4";
    return groupOf(p.z).color;
  };

  const toggle = (k: keyof typeof layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const sorted = useMemo(() => [...subs].sort((a, b) => (a.id === sel ? 1 : b.id === sel ? -1 : 0)), [subs, sel]);

  return (
    <div className="tzmap">
      <div className="tz-search">
        <label>Where&apos;s the contractor?</label>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setHit(null); }}
          placeholder="Type a city, state or province (e.g. Tulsa, Texas, Alberta)"
          autoComplete="off"
        />
        {q && !hit && hits.length > 0 && (
          <div className="tz-hits">
            {hits.map((h) => (
              <button type="button" key={h.key} onClick={() => { setHit(h); setSel(h.state); setQ(h.title + (h.sub && h.title !== h.sub ? ", " + h.sub : "")); }}>
                <b>{h.title}</b> <span>{h.title === PLACES[h.state]?.name ? (PLACES[h.state]?.split ? "(most of it)" : "") : h.sub}</span>
              </button>
            ))}
          </div>
        )}
        {q.trim().length >= 2 && !hit && hits.length === 0 && <div className="small" style={{ marginTop: 6 }}>Not in the list. Try the state or province instead.</div>}
        {hit && now && (() => {
          const theirs = offsetMin(hit.tz, at);
          const h = partsIn(hit.tz, at).h;
          const ok = h >= 8 && h < 20;
          return (
            <div className="tz-answer">
              <div className="tz-answer-t">{time(hit.tz)} <span>({zoneAbbr(hit.tz, at)})</span></div>
              <div className="tz-answer-w">in {hit.title}{hit.title !== hit.sub && hit.sub ? `, ${hit.sub}` : ""} · <b>{diffText(theirs, mine)}</b></div>
              <div className={"tz-ok " + (ok ? "yes" : "no")}>{ok ? "Good time to text them" : h < 8 ? "Too early there. Wait till 8am their time" : "Too late there. Text them tomorrow after 8am"}</div>
              {hit.title === PLACES[hit.state]?.name && PLACES[hit.state]?.split && <div className="small" style={{ marginTop: 6 }}>Part of {hit.title} is on a different clock. Ask what city they&apos;re in, or see the note under the map.</div>}
            </div>
          );
        })()}
      </div>

      <div className="tz-clocks">
        {GROUPS.map((g) => {
          const off = offsetMin(g.tz, at);
          const isMine = off === mine;
          return (
            <div key={g.key} className={"tz-clock" + (isMine ? " me" : "")} style={{ borderColor: g.color }}>
              <i style={{ background: g.color }} />
              <div className="tz-clock-t">{now ? time(g.tz) : "--:--"}</div>
              <div className="tz-clock-n">{g.title} <span>({zoneAbbr(g.tz, at)})</span></div>
              <div className="tz-clock-d">{isMine ? "your time" : diffText(off, mine)}</div>
            </div>
          );
        })}
      </div>

      <div className="tz-layers">
        <span className="small" style={{ fontWeight: 700 }}>Layers:</span>
        <button type="button" className={layers.zones ? "on" : ""} onClick={() => toggle("zones")}>Time zone colours</button>
        <button type="button" className={layers.lines ? "on" : ""} onClick={() => toggle("lines")}>State / province lines</button>
        <button type="button" className={layers.names ? "on" : ""} onClick={() => toggle("names")}>Names</button>
        <button type="button" className={"tz-zoom" + (zoom ? " on" : "")} onClick={() => setZoom((z) => !z)}>{zoom ? "Zoom out" : "Zoom in"}</button>
      </div>

      <div className={"tz-svgwrap" + (zoom ? " zoomed" : "")}>
        <svg viewBox={`0 0 ${geo.w} ${geo.h}`} role="img" aria-label="Time zone map of Canada and the US">
          <defs>
            {GROUPS.map((g) => (
              <pattern key={g.key} id={`hatch-${g.key}`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="4" height="9" fill={g.color} />
              </pattern>
            ))}
          </defs>
          {/* layer 1: zone colours */}
          <g>
            {subs.map((s) => (
              <path key={s.id} d={s.d} fill={fill(s.id)} onClick={() => setSel(s.id === sel ? "" : s.id)} style={{ cursor: "pointer" }} />
            ))}
          </g>
          {/* layer 2: split states, striped with their second zone */}
          {layers.zones && (
            <g pointerEvents="none">
              {subs.filter((s) => PLACES[s.id]?.split).map((s) => (
                <path key={s.id} d={s.d} fill={`url(#hatch-${PLACES[s.id].split})`} opacity={0.85} />
              ))}
            </g>
          )}
          {/* layer 3: state / province lines + the Canada-US border */}
          <g pointerEvents="none" fill="none">
            {layers.lines && subs.map((s) => <path key={s.id} d={s.d} stroke="#fff" strokeWidth={1.1} />)}
            <path d={geo.border} stroke="#475467" strokeWidth={1.6} />
            {sorted.filter((s) => s.id === sel).map((s) => <path key={s.id} d={s.d} stroke="#101828" strokeWidth={3} />)}
          </g>
          {/* layer 4: names */}
          {layers.names && (
            <g pointerEvents="none" className="tz-names">
              {subs.filter((s) => !SMALL.has(s.id)).map((s) => {
                const l = TINY.has(s.id) ? { lines: [s.id], size: 9 } : label(s);
                return (
                  <text key={s.id} x={s.x} y={s.y - ((l.lines.length - 1) * l.size) / 2} fontSize={l.size}>
                    {l.lines.map((ln, i) => <tspan key={i} x={s.x} dy={i ? l.size * 1.05 : 0}>{ln}</tspan>)}
                  </text>
                );
              })}
            </g>
          )}
          {Object.entries((geo as any).marks as Record<string, [number, number]>).map(([n, [x, y]]) => (
            <g key={n} pointerEvents="none">
              <circle cx={x} cy={y} r={5} fill="#101828" stroke="#fff" strokeWidth={2} />
              <text x={x + 8} y={y + 4} fontSize={12} fontWeight={800} fill="#101828" stroke="#fff" strokeWidth={3} paintOrder="stroke">{n}</text>
            </g>
          ))}
        </svg>
      </div>

      {place ? (
        <div className="tz-info" style={{ borderColor: groupOf(place.z).color }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div>
              <b style={{ fontSize: 17 }}>{place.name}</b>
              <div className="small">
                {groupOf(place.z).title} · <b>{zoneAbbr(place.tz, at)}</b> · {utcLabel(offsetMin(place.tz, at))}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{now ? time(place.tz) : "--:--"}</div>
              <div className="small">{diffText(offsetMin(place.tz, at), mine)}</div>
            </div>
          </div>
          {place.note && <div className="tz-note">{place.note}</div>}
          {place.split && <div className="small" style={{ marginTop: 6 }}>Striped = part of it is on {groupOf(place.split).title} time.</div>}
        </div>
      ) : (
        <div className="small" style={{ textAlign: "center" }}>Tap any state or province to see its time zone and what time it is there.</div>
      )}

      <div className="tz-legend">
        {GROUPS.map((g) => (
          <div key={g.key}><i style={{ background: g.color }} /><b>{g.title} {utcLabel(offsetMin(g.tz, at))}</b><span>{g.who}</span></div>
        ))}
        <div><i className="striped" /><b>Striped</b><span>State or province split between two zones. Tap it to see where.</span></div>
      </div>

      <div className={outOfSeason ? "note err" : "small"} style={{ lineHeight: 1.6 }}>
        {outOfSeason
          ? "Heads up: clocks changed on March 14, 2027. Ottawa and the US moved ahead an hour but BC, Alberta, Manitoba and Saskatchewan didn't. Get this map updated."
          : `Good from Nov 1, 2026 to Mar 13, 2027. On Mar 14 Ottawa and the US jump ahead an hour, but BC, Alberta, Manitoba, Saskatchewan and Yukon stay put. You're on ${zoneName(viewer)}.`}
      </div>
    </div>
  );
}
