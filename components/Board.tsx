"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { markCallDone, setStage } from "../app/actions";

export type BoardCard = { id: string; stage: string; value: number; name?: string; outcome?: string; next?: string; node: React.ReactNode };

const DONE_OUTCOMES = ["Showed, good fit", "Showed, thinking about it", "Showed, not a fit"];
export type BoardCol = { key: string; label: string; color: string };

const money = (n: number) => (n ? "$" + Math.round(n).toLocaleString("en-CA") : "$0");

function Card({ card, justDragged }: { card: BoardCard; justDragged: React.MutableRefObject<boolean> }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: card.id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={"drag" + (isDragging ? " ghost" : "")}
      onClickCapture={(e) => {
        if (justDragged.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {card.node}
    </div>
  );
}

function Column({ col, cards, justDragged }: { col: BoardCol; cards: BoardCard[]; justDragged: React.MutableRefObject<boolean> }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.key });
  const total = cards.reduce((a, c) => a + (c.value || 0), 0);
  return (
    <div ref={setNodeRef} className={"col" + (isOver ? " over" : "")} style={{ ["--c" as any]: col.color }}>
      <div className="ch">
        <b>{col.label}</b>
        <span className="meta">{cards.length} · {money(total)}</span>
      </div>
      <div className="cards">
        {cards.length === 0 ? (
          <div className="small drop-hint">{isOver ? "Drop here" : "Empty"}</div>
        ) : (
          cards.map((c) => <Card key={c.id} card={c} justDragged={justDragged} />)
        )}
      </div>
    </div>
  );
}

export default function Board({ cols, cards: initial }: { cols: BoardCol[]; cards: BoardCard[] }) {
  const router = useRouter();
  const [cards, setCards] = useState(initial);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const justDragged = useRef(false);
  const [ask, setAsk] = useState<{ card: BoardCard; from: string } | null>(null);
  const [outcome, setOutcome] = useState("");
  const [next, setNext] = useState("");

  useEffect(() => setCards(initial), [initial]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } })
  );

  function onStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
    justDragged.current = true;
    try { navigator.vibrate?.(15); } catch {}
  }

  function onEnd(e: DragEndEvent) {
    setActiveId(null);
    setTimeout(() => (justDragged.current = false), 50);
    const id = String(e.active.id);
    const to = e.over ? String(e.over.id) : null;
    const card = cards.find((c) => c.id === id);
    if (!card || !to || card.stage === to) return;
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, stage: to } : c)));
    if (to === "calldone") {
      setOutcome(card.outcome && DONE_OUTCOMES.includes(card.outcome) ? card.outcome : "");
      setNext("");
      setAsk({ card, from: card.stage });
      return;
    }
    const fd = new FormData();
    fd.set("id", id);
    fd.set("stage", to);
    startTransition(async () => {
      try {
        await setStage(fd);
      } finally {
        router.refresh();
      }
    });
  }

  const active = activeId ? cards.find((c) => c.id === activeId) : null;

  function saveDone(skip = false) {
    if (!ask) return;
    const fd = new FormData();
    fd.set("id", ask.card.id);
    if (!skip) { fd.set("outcome", outcome); fd.set("next_step", next.trim()); }
    setAsk(null);
    startTransition(async () => {
      try { await markCallDone(fd); } finally { router.refresh(); }
    });
  }
  function cancelDone() {
    if (!ask) return;
    setCards((cs) => cs.map((c) => (c.id === ask.card.id ? { ...c, stage: ask.from } : c)));
    setAsk(null);
  }

  return (
    <DndContext autoScroll={{ acceleration: 3, threshold: { x: 0.12, y: 0.1 } }} sensors={sensors} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => { setActiveId(null); justDragged.current = false; }}>
      <div className={"board" + (activeId ? " dragging" : "")}>
        {cols.map((col) => (
          <Column key={col.key} col={col} cards={cards.filter((c) => c.stage === col.key)} justDragged={justDragged} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{active ? <div className="drag lifted">{active.node}</div> : null}</DragOverlay>
      {ask && (
        <div className="pop-bg" onClick={cancelDone}>
          <form className="pop" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); saveDone(); }}>
            <div className="pop-h">
              <div><b>Call done</b><div className="small">{ask.card.name}</div></div>
              <button type="button" className="x" onClick={cancelDone} aria-label="Cancel">✕</button>
            </div>
            <label>How&apos;d it go?</label>
            <div className="pop-chips">
              {DONE_OUTCOMES.map((o) => (
                <button type="button" key={o} className={outcome === o ? "on" : ""} onClick={() => setOutcome(outcome === o ? "" : o)}>{(o.replace("Showed, ", "")).replace(/^./, (c) => c.toUpperCase())}</button>
              ))}
            </div>
            <label htmlFor="pop-next">What&apos;s next?</label>
            <input id="pop-next" value={next} onChange={(e) => setNext(e.target.value)} placeholder="e.g. Walk him through the setup next week" autoFocus autoComplete="off" enterKeyHint="done" />
            <div className="pop-btns">
              <button type="submit" className="btn">Save</button>
              <button type="button" className="btn ghost" onClick={() => saveDone(true)}>Skip</button>
            </div>
            <div className="small">Didn&apos;t show? Cancel and drag it back to Call booked, then open it to log a no-show.</div>
          </form>
        </div>
      )}
    </DndContext>
  );
}
