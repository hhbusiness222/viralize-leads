"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import geo from "../lib/tzmap-geo.json";
import { GROUPS, PLACES, type ZoneKey } from "../lib/tzmap-zones";
import { formatIn, offsetMin, partsIn, utcLabel, zoneAbbr, zoneName } from "../lib/zones";
import { CITIES } from "../lib/tzcities";
import { areaCodeFrom, looksLikePhone } from "../lib/areacodes";

type Sub = { id: string; d: string; x: number; y: number; bw: number; bh: number };
type MapCity = { name: string; region: string; x: number; y: number; pri: number };
const G = geo as unknown as {
  w: number; h: number; subs: Sub[]; border: string; zones: Record<string, string>;
  grid: { cell: number; gw: number; gh: number; rle: string }; cities: MapCity[];
};

// grid letters -> zone groups
const LETTER: Record<string, ZoneKey> = { N: "NST", A: "AST", E: "E", C: "C", M: "M", P: "P", K: "AK", H: "HI" };
const groupOf = (k: ZoneKey) => GROUPS.find((g) => g.key === k)!;
const SHORT: Record<string, string> = { NL: "Newfoundland", PE: "PEI", NT: "N.W.T.", DC: "" };
const SMALL = new Set(["DC", "RI", "DE"]);
const TINY = new Set(["CT", "NJ", "MD", "MA", "VT", "NH", "PE"]);

// decode the run-length grid once
let GRID: string[] | null = null;
function zoneAt(x: number, y: number): ZoneKey | null {
  if (!GRID) {
    GRID = [];
    for (const m of Array.from(G.grid.rle.matchAll(/(\d+)(.)/g))) for (let i = 0; i < Number(m[1]); i++) GRID.push(m[2]);
  }
  const i = Math.floor(x / G.grid.cell), j = Math.floor(y / G.grid.cell);
  if (i < 0 || j < 0 || i >= G.grid.gw || j >= G.grid.gh) return null;
  return LETTER[GRID[j * G.grid.gw + i]] || null;
}

/** Full name if it fits inside the shape, otherwise the 2-letter code. */
function label(s: Sub): { lines: string[]; size: number } {
  const name = SHORT[s.id] ?? PLACES[s.id]?.name ?? s.id;
  if (!name) return { lines: [], size: 0 };
  const words = name.split(" ");
  const half = Math.ceil(words.length / 2);
  const two = words.length > 1 && s.bh > 34 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : [name];
  const longest = Math.max(...two.map((w) => w.length));
  const size = Math.min(14, (s.bw * 0.82) / (longest * 0.62));
  if (size >= 8.5) return { lines: two, size };
  return { lines: [s.id], size: Math.max(8, Math.min(11, s.bw / 2.2)) };
}

function diffText(theirs: number, mine: number) {
  const d = (theirs - mine) / 60;
  if (d === 0) return "same time as you";
  const n = Math.abs(d);
  const hrs = `${n % 1 ? n.toFixed(1) : n} hr${n === 1 ? "" : "s"}`;
  return d < 0 ? `${hrs} behind you` : `${hrs} ahead of you`;
}

type Hit = { key: string; title: string; sub: string; tz: string; state: string; city?: string; note?: string };
function search(q: string): Hit[] {
  const t = q.trim().toLowerCase();
  if (looksLikePhone(q)) {
    const a = areaCodeFrom(q);
    if (!a) return [];
    const where = PLACES[a.region]?.name || a.region;
    return [{ key: "ac" + a.code, title: `${a.code} area code`, sub: `around ${a.city}, ${where}`, tz: a.tz, state: a.region, city: a.city, note: a.note }];
  }
  if (t.length < 2) return [];
  const out: Hit[] = [];
  for (const [id, p] of Object.entries(PLACES)) {
    if (p.name.toLowerCase().startsWith(t) || id.toLowerCase() === t) out.push({ key: id, title: p.name, sub: "", tz: p.tz, state: id });
  }
  for (const c of CITIES) if (c.name.toLowerCase().startsWith(t)) out.push({ key: c.name + c.region, title: c.name, sub: PLACES[c.region]?.name || c.region, tz: c.tz, state: c.region });
  for (const c of CITIES) {
    const n = c.name.toLowerCase();
    if (!n.startsWith(t) && n.includes(t)) out.push({ key: c.name + c.region, title: c.name, sub: PLACES[c.region]?.name || c.region, tz: c.tz, state: c.region });
  }
  return out.slice(0, 7);
}

const cityTz = (name: string, region: string) => CITIES.find((c) => c.name === name && c.region === region)?.tz;

type Pick = { title: string; sub: string; tz: string; state: string; note?: string };
type View = { x: number; y: number; w: number; h: number };
const FULL: View = { x: 0, y: 0, w: G.w, h: G.h };

export default function TimezoneMap({ viewer }: { viewer: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [layers, setLayers] = useState({ zones: true, lines: true, names: true, cities: true });
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Hit | null>(null);
  const [view, setView] = useState<View>(FULL);
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const drag = useRef<{ pts: Map<number, { x: number; y: number }>; moved: boolean; start?: View; startDist?: number; startMid?: { x: number; y: number } }>({ pts: new Map(), moved: false });
  const hits = useMemo(() => search(q), [q]);
  const [px, setPx] = useState(1000); // rendered width of the map in screen pixels
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(el.getBoundingClientRect().width || 1000));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const at = now || new Date("2026-12-15T17:00:00Z");
  const mine = offsetMin(viewer, at);
  const outOfSeason = at.getTime() >= Date.UTC(2027, 2, 14, 7);
  const time = (tz: string) => formatIn(tz, at, { hour: "numeric", minute: "2-digit" });
  const k = G.w / view.w; // zoom level

  // ---------- zoom / pan ----------
  const toSvg = (cx: number, cy: number, v = viewRef.current) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: v.x + ((cx - r.left) / r.width) * v.w, y: v.y + ((cy - r.top) / r.height) * v.h };
  };
  const clamp = (v: View): View => {
    const w = Math.min(G.w, Math.max(G.w / 10, v.w)), h = (w * G.h) / G.w;
    const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    return { w, h, x: Math.min(G.w - w, Math.max(0, cx - w / 2)), y: Math.min(G.h - h, Math.max(0, cy - h / 2)) };
  };
  const zoomAt = (factor: number, px?: number, py?: number) =>
    setView((v) => {
      const cx = px ?? v.x + v.w / 2, cy = py ?? v.y + v.h / 2;
      const w = Math.min(G.w, Math.max(G.w / 10, v.w / factor)), f = v.w / w;
      const h = (w * G.h) / G.w;
      return { w, h, x: Math.min(G.w - w, Math.max(0, cx - (cx - v.x) / f)), y: Math.min(G.h - h, Math.max(0, cy - (cy - v.y) / f)) };
    });
  const focus = (x: number, y: number, zoom = 3) => setView(clamp({ w: G.w / zoom, h: G.h / zoom, x: x - G.w / zoom / 2, y: y - G.h / zoom / 2 }));

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // normal scrolling moves the page; only zoom when Ctrl/Cmd is held (or a trackpad pinch)
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDown = (e: React.PointerEvent) => {
    svgRef.current?.setPointerCapture?.(e.pointerId);
    const d = drag.current;
    d.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (d.pts.size === 1) d.moved = false;
    d.start = viewRef.current;
    if (d.pts.size === 2) {
      const [a, b] = Array.from(d.pts.values());
      d.startDist = Math.hypot(a.x - b.x, a.y - b.y);
      d.startMid = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
      d.moved = true;
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.pts.has(e.pointerId) || !d.start) return;
    const prev = d.pts.get(e.pointerId)!;
    d.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svgRef.current!.getBoundingClientRect();
    if (d.pts.size === 1) {
      if (Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y) > 0) {
        const v = viewRef.current;
        const dx = ((e.clientX - prev.x) / r.width) * v.w, dy = ((e.clientY - prev.y) / r.height) * v.h;
        if (Math.abs(dx) + Math.abs(dy) > 0.5) d.moved = true;
        setView((cur) => ({ ...cur, x: Math.min(G.w - cur.w, Math.max(0, cur.x - dx)), y: Math.min(G.h - cur.h, Math.max(0, cur.y - dy)) }));
      }
    } else if (d.pts.size === 2 && d.startDist && d.startMid) {
      const [a, b] = Array.from(d.pts.values());
      const f = Math.hypot(a.x - b.x, a.y - b.y) / d.startDist;
      const s = d.start, m = d.startMid;
      const w = Math.min(G.w, Math.max(G.w / 10, s.w / f)), ff = s.w / w, h = (w * G.h) / G.w;
      setView({ w, h, x: Math.min(G.w - w, Math.max(0, m.x - (m.x - s.x) / ff)), y: Math.min(G.h - h, Math.max(0, m.y - (m.y - s.y) / ff)) });
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    const wasDrag = d.moved;
    d.pts.delete(e.pointerId);
    if (d.pts.size === 0) {
      if (!wasDrag) {
        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (target) tapAt(e.clientX, e.clientY, target);
      }
      d.moved = false;
    } else {
      d.start = viewRef.current;
      d.startDist = undefined;
    }
  };

  // ---------- tapping ----------
  const tapAt = (cx: number, cy: number, target: Element) => {
    const city = target.closest?.("[data-city]")?.getAttribute("data-city");
    if (city) {
      const c = G.cities.find((x) => x.name + x.region === city)!;
      const tz = cityTz(c.name, c.region);
      if (tz) return setPick({ title: c.name, sub: PLACES[c.region]?.name || c.region, tz, state: c.region });
    }
    const id = target.closest?.("[data-id]")?.getAttribute("data-id");
    if (!id || !PLACES[id]) return setPick(null);
    const p = toSvg(cx, cy);
    const place = PLACES[id];
    const zk = id === "HI" ? "HI" : zoneAt(p.x, p.y) || place.z;
    const tz = zk === place.z ? place.tz : groupOf(zk).tz;
    setPick({ title: place.name, sub: zk === place.z ? "" : "this part", tz, state: id, note: place.note });
  };

  const choose = (h: Hit) => {
    setChosen(h);
    if (!h.city) setQ(h.title + (h.sub ? ", " + h.sub : ""));
    const c = G.cities.find((x) => x.name === (h.city || h.title) && x.region === h.state);
    const s = G.subs.find((x) => x.id === h.state);
    if (c) focus(c.x, c.y, 3.5);
    else if (s && s.id !== "HI") focus(s.x, s.y, Math.max(1.5, Math.min(4, 300 / Math.max(s.bw, s.bh))));
    setPick({ title: h.title, sub: h.sub, tz: h.tz, state: h.state, note: h.note || (h.sub ? undefined : PLACES[h.state]?.note) });
  };

  const toggle = (key: keyof typeof layers) => setLayers((l) => ({ ...l, [key]: !l[key] }));
  const eff = px / view.w; // screen pixels per map unit
  const u = (screenPx: number) => screenPx / eff; // size in map units that shows as screenPx on screen
  const minPri = eff < 0.55 ? 0 : eff < 1.4 ? 1 : eff < 2.6 ? 2 : 3;
  const pickColor = pick ? (GROUPS.find((g) => offsetMin(g.tz, at) === offsetMin(pick.tz, at))?.color || "#c4b5fd") : "";

  return (
    <div className="tzmap">
      <div className="tz-search">
        <label>Where&apos;s the contractor?</label>
        <input value={q} onChange={(e) => { setQ(e.target.value); setChosen(null); }} placeholder="Type an area code or phone number (613), or a city or state (Tulsa, Texas)" autoComplete="off" />
        {q && !chosen && hits.length > 0 && (
          <div className="tz-hits">
            {hits.map((h) => (
              <button type="button" key={h.key} onClick={() => choose(h)}>
                <b>{h.title}</b> <span>{h.sub}</span>
              </button>
            ))}
          </div>
        )}
        {q.trim().length >= 2 && !chosen && hits.length === 0 && <div className="small" style={{ marginTop: 6 }}>{looksLikePhone(q) ? "Don't know that area code. Try the city or state, or tap it on the map." : "Not in the list. Try an area code, the state or province, or tap it on the map."}</div>}
        {chosen && now && (() => {
          const h = partsIn(chosen.tz, at).h;
          const ok = h >= 8 && h < 20;
          const split = !chosen.sub && PLACES[chosen.state]?.split;
          return (
            <div className="tz-answer">
              <div className="tz-answer-t">{time(chosen.tz)} <span>({zoneAbbr(chosen.tz, at)})</span></div>
              <div className="tz-answer-w">{chosen.city ? `${chosen.title}, ${chosen.sub}` : `in ${chosen.title}${chosen.sub ? `, ${chosen.sub}` : ""}`} · <b>{diffText(offsetMin(chosen.tz, at), mine)}</b></div>
              <div className={"tz-ok " + (ok ? "yes" : "no")}>{ok ? "Good time to text them" : h < 8 ? "Too early there. Wait till 8am their time" : "Too late there. Text them tomorrow after 8am"}</div>
              {chosen.note ? <div className="tz-note">Heads up: {chosen.note}</div> : split && <div className="tz-note">Heads up: {PLACES[chosen.state].note} Ask what city they&apos;re in.</div>}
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
              <div className="tz-clock-t">{now ? time(g.tz) : "--:--"}</div>
              <div className="tz-clock-n">{g.title} <span>({zoneAbbr(g.tz, at)})</span></div>
              <div className="tz-clock-d">{isMine ? "your time" : diffText(off, mine)}</div>
            </div>
          );
        })}
      </div>

      <div className="tz-layers">
        <span className="small" style={{ fontWeight: 700 }}>Show:</span>
        <button type="button" className={layers.zones ? "on" : ""} onClick={() => toggle("zones")}>Time zones</button>
        <button type="button" className={layers.lines ? "on" : ""} onClick={() => toggle("lines")}>Borders</button>
        <button type="button" className={layers.names ? "on" : ""} onClick={() => toggle("names")}>State names</button>
        <button type="button" className={layers.cities ? "on" : ""} onClick={() => toggle("cities")}>Cities</button>
      </div>

      <div className="tz-svgwrap">
        <div className="tz-zoombtns">
          <button type="button" onClick={() => zoomAt(1.6)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => zoomAt(1 / 1.6)} aria-label="Zoom out">−</button>
          {k > 1.01 && <button type="button" className="wide" onClick={() => setView(FULL)}>Reset</button>}
        </div>
        <svg
          ref={svgRef}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          role="img"
          aria-label="Time zone map of Canada and the US"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          style={{ touchAction: "none" }}
        >
          <defs>
            <clipPath id="tz-land">{G.subs.filter((s) => s.id !== "HI").map((s) => <path key={s.id} d={s.d} />)}</clipPath>
          </defs>
          <g>{G.subs.map((s) => <path key={s.id} d={s.d} fill={s.id === "HI" && layers.zones ? groupOf("HI").color : "#eef0f4"} />)}</g>
          {layers.zones && (
            <g clipPath="url(#tz-land)" pointerEvents="none">
              {Object.entries(G.zones).map(([letter, d]) => <path key={letter} d={d} fill={groupOf(LETTER[letter]).color} />)}
            </g>
          )}
          <g>
            {G.subs.map((s) => (
              <path key={s.id} data-id={s.id} d={s.d} fill="transparent" stroke={layers.lines ? "#fff" : "none"} strokeWidth={1.1 / k} style={{ cursor: "pointer" }} />
            ))}
            <path d={G.border} fill="none" stroke="#475467" strokeWidth={1.6 / k} pointerEvents="none" />
            {pick && G.subs.filter((s) => s.id === pick.state).map((s) => <path key="sel" d={s.d} fill="none" stroke="#101828" strokeWidth={2.5 / k} pointerEvents="none" />)}
          </g>
          {layers.names && (
            <g pointerEvents="none" className="tz-names">
              {G.subs.filter((s) => !SMALL.has(s.id)).map((s) => {
                const l = TINY.has(s.id) ? { lines: [s.id], size: 9 } : label(s);
                const size = l.size / Math.sqrt(k);
                return (
                  <text key={s.id} x={s.x} y={s.y - ((l.lines.length - 1) * size) / 2} fontSize={size} strokeWidth={3 / k} opacity={layers.cities && k > 1.6 ? 0.45 : 1}>
                    {l.lines.map((ln, i) => <tspan key={i} x={s.x} dy={i ? size * 1.05 : 0}>{ln}</tspan>)}
                  </text>
                );
              })}
            </g>
          )}
          {layers.cities && (
            <g className="tz-cities">
              {G.cities.filter((c) => c.pri <= minPri).map((c) => (
                <g key={c.name + c.region} data-city={c.name + c.region} style={{ cursor: "pointer" }}>
                  <circle cx={c.x} cy={c.y} r={u(c.pri === 1 ? 3.5 : 3)} fill="#101828" stroke="#fff" strokeWidth={u(1.2)} />
                  <text x={c.x + u(6)} y={c.y + u(4)} fontSize={u(c.pri === 1 ? 12 : 11)} strokeWidth={u(3)}>{c.name}</text>
                  <circle cx={c.x} cy={c.y} r={u(12)} fill="transparent" />
                </g>
              ))}
            </g>
          )}
        </svg>
        <div className="tz-hint">Drag · +/− or pinch to zoom · tap for the time</div>
      </div>

      {pick ? (
        <div className="tz-info" style={{ borderColor: pickColor }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
            <div>
              <b style={{ fontSize: 17 }}>{pick.title}</b>
              {pick.sub && <span className="small"> {pick.sub === "this part" ? "(this part of it)" : `, ${pick.sub}`}</span>}
              <div className="small"><b>{zoneAbbr(pick.tz, at)}</b> · {utcLabel(offsetMin(pick.tz, at))}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{now ? time(pick.tz) : "--:--"}</div>
              <div className="small">{diffText(offsetMin(pick.tz, at), mine)}</div>
            </div>
          </div>
          {pick.note && <div className="tz-note">{pick.note}</div>}
        </div>
      ) : (
        <div className="small" style={{ textAlign: "center" }}>Tap any spot on the map to see the time there. Zoom in to see more cities.</div>
      )}

      <div className="tz-legend">
        {GROUPS.map((g) => (
          <div key={g.key}><i style={{ background: g.color }} /><b>{g.title} {utcLabel(offsetMin(g.tz, at))}</b><span>{g.who}</span></div>
        ))}
      </div>

      <div className={outOfSeason ? "note err" : "small"} style={{ lineHeight: 1.6 }}>
        {outOfSeason
          ? "Heads up: clocks changed on March 14, 2027. Ottawa and the US moved ahead an hour but BC, Alberta, Manitoba and Saskatchewan didn't. Get this map updated."
          : `Good from Nov 1, 2026 to Mar 13, 2027. On Mar 14 Ottawa and the US jump ahead an hour, but BC, Alberta, Manitoba, Saskatchewan and Yukon stay put. You're on ${zoneName(viewer)}.`}
      </div>
    </div>
  );
}
