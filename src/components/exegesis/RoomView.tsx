import { useCallback, useEffect, useMemo, useState } from "react";
import type { AmnesiacState } from "@/lib/amnesiac";
import { compileRoom, gaze, laneFrom, openingBuilding, testimony, ROOM_W, ROOM_H, type RoomProp, type RoomOccupant } from "@/lib/room-projection";

const T = 16; // tile size in pixels, scaled up crisply
type Note = { at: string; text: string };

function Sprite({ p }: { p: RoomProp }) {
  const x = p.x * T, y = p.y * T;
  if (p.item) return <g><rect x={x + 7} y={y + 1} width={2} height={11} fill="var(--ink)" /><rect x={x + 4} y={y + 11} width={8} height={4} fill="var(--indigo)" /><rect x={x + 5} y={y + 3} width={6} height={2} fill="var(--ink)" opacity={0.7} /></g>;
  switch (p.fixture) {
    case "hearth": return <g><rect x={x} y={y + 4} width={T} height={12} fill="var(--ink)" /><rect x={x + 3} y={y + 9} width={10} height={5} fill="var(--vermilion)" /><rect x={x + 6} y={y + 7} width={4} height={3} fill="var(--paper)" opacity={0.6} /></g>;
    case "window": return <g><rect x={x + 2} y={y + 3} width={12} height={9} fill="var(--indigo)" /><rect x={x + 7} y={y + 3} width={2} height={9} fill="var(--ink)" /></g>;
    case "door": return <g><rect x={x + 2} y={y} width={12} height={T} fill="var(--ink)" /><rect x={x + 11} y={y + 8} width={2} height={2} fill="var(--vermilion)" /></g>;
    case "bed": return <g><rect x={x} y={y + 2} width={T} height={T * 2 - 4} fill="var(--indigo)" opacity={0.7} /><rect x={x + 2} y={y + 3} width={12} height={5} fill="var(--paper)" /></g>;
    case "bench": return <rect x={x - T} y={y + 6} width={T * 3} height={5} fill="var(--ink)" opacity={0.75} />;
    case "shelf": return <g><rect x={x + 1} y={y + 2} width={14} height={2} fill="var(--ink)" /><rect x={x + 3} y={y - 3} width={3} height={5} fill="var(--vermilion)" /><rect x={x + 7} y={y - 2} width={3} height={4} fill="var(--indigo)" /></g>;
  }
  return null;
}

function Person({ o, scholar }: { o?: RoomOccupant; scholar?: { x: number; y: number } }) {
  const px = (o ?? scholar)!.x * T, py = (o ?? scholar)!.y * T;
  const robe = scholar ? "var(--vermilion)" : "var(--indigo)";
  return <g><rect x={px + 5} y={py} width={6} height={5} fill="var(--paper-deep)" stroke="var(--ink)" strokeWidth={1} /><rect x={px + 4} y={py + 5} width={8} height={8} fill={robe} /><rect x={px + 5} y={py + 13} width={2} height={3} fill="var(--ink)" /><rect x={px + 9} y={py + 13} width={2} height={3} fill="var(--ink)" /></g>;
}

export function RoomView({ state }: { state: AmnesiacState }) {
  const [buildingId, setBuildingId] = useState(() => openingBuilding(state)?.id ?? "");
  const room = useMemo(() => compileRoom(state, buildingId), [state, buildingId]);
  const [pos, setPos] = useState(room?.spawn ?? { x: 5, y: 6 });
  const [looking, setLooking] = useState<RoomProp | null>(null);
  const [talking, setTalking] = useState<RoomOccupant | null>(null);
  const [said, setSaid] = useState<string[]>([]);
  const [lane, setLane] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => { if (room) setPos(room.spawn); setLooking(null); setTalking(null); setSaid([]); }, [room]);
  // The room draws itself outward from the Scholar, tile by tile, before anything in it appears.
  const [reveal, setReveal] = useState(0);
  useEffect(() => { setReveal(0); const t = setInterval(() => setReveal(r => { if (r >= ROOM_W + ROOM_H) { clearInterval(t); return r; } return r + 1; }), 70); return () => clearInterval(t); }, [room]);
  const ready = reveal >= ROOM_W + ROOM_H;

  const blocked = useCallback((x: number, y: number) => x < 0 || y < 1 || x >= ROOM_W || y >= ROOM_H - 1 || !!room?.props.some(p => p.x === x && p.y === y) || !!room?.occupants.some(o => o.x === x && o.y === y), [room]);
  const near = <A extends { x: number; y: number }>(a: A) => Math.abs(a.x - pos.x) + Math.abs(a.y - pos.y) <= 1 || (a.y === 0 && a.x === pos.x && pos.y === 1) || (a.y === ROOM_H - 1 && a.x === pos.x && pos.y === ROOM_H - 2);
  const note = (text: string) => setNotes(n => n.some(x => x.text === text) ? n : [...n, { at: `${notes.length + 1}`, text }]);

  const act = useCallback(() => {
    if (!room) return;
    const prop = room.props.find(near), occ = room.occupants.find(near);
    if (prop?.fixture === "door") { setLane(true); return; }
    if (occ) { setTalking(occ); setSaid([]); return; }
    if (prop) { setLooking(prop); note(gaze(prop, room.terrain)); }
  }, [room, pos]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (lane) return;
      const d: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      const v = d[e.key];
      if (v) { e.preventDefault(); if (!ready) return; setPos(p => blocked(p.x + v[0], p.y + v[1]) ? p : { x: p.x + v[0], y: p.y + v[1] }); return; }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); act(); }
      if (e.key === "Escape") { setLooking(null); setTalking(null); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [blocked, act, lane, ready]);

  if (!room) return <p className="p-8">There is no finished house in this world yet for the Scholar to wake in.</p>;
  const ask = (p: RoomProp) => { if (!talking) return; const lines = testimony(state, talking, p); setSaid(lines); note(`${talking.name}: “${lines.join(" ")}”`); };
  const neighbours = laneFrom(state, buildingId);

  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-4 md:grid-cols-[1fr_18rem]">
      <section className="space-y-3">
        <svg viewBox={`0 0 ${ROOM_W * T} ${ROOM_H * T}`} className="w-full border-4 border-ink bg-ink" style={{ imageRendering: "pixelated" }} shapeRendering="crispEdges" role="img" aria-label="The room you are standing in">
          {ready && <rect width={ROOM_W * T} height={T} fill="var(--ink)" opacity={0.85} />}
          {Array.from({ length: ROOM_W * (ROOM_H - 1) }, (_, i) => { const x = i % ROOM_W, y = 1 + Math.floor(i / ROOM_W); if (Math.abs(x - pos.x) + Math.abs(y - pos.y) > reveal) return null; return <rect key={i} x={x * T} y={y * T} width={T} height={T} fill={(x + y) % 2 ? "var(--paper)" : "var(--paper-deep)"} opacity={room.floor === "turf" ? 0.75 : 1} stroke="var(--ink)" strokeOpacity={room.floor === "plank" ? 0.12 : 0.05} />; })}
          {ready && room.props.map(p => <g key={p.id} onClick={() => { const t = { x: p.x, y: Math.min(Math.max(p.y + (p.y === 0 ? 1 : 0), 1), ROOM_H - 2) }; if (!blocked(t.x, t.y)) setPos(t); }} className="cursor-pointer"><Sprite p={p} /></g>)}
          {ready && room.occupants.map(o => <g key={o.id} className="cursor-pointer" onClick={() => { setTalking(o); setSaid([]); }}><Person o={o} /></g>)}
          <Person scholar={pos} />
        </svg>
        <p className="label">Arrow keys or WASD to walk · Space to look, speak or open · Esc to step back</p>
        {looking && !talking && <div className="border-2 border-ink bg-paper p-3"><p className="leading-relaxed">{gaze(looking, room.terrain)}</p></div>}
        {talking && (
          <div className="space-y-2 border-2 border-indigo bg-paper p-3">
            <p className="font-display">{talking.name}</p>
            {said.length ? said.map(l => <p key={l}>“{l}”</p>) : <p className="text-ink/70">They look up, waiting. Point at something you can both see.</p>}
            <div className="flex flex-wrap gap-2">
              {room.props.filter(p => p.kind === "item" || p.fixture === "hearth" || p.fixture === "door").map(p => (
                <button key={p.id} className="border border-ink px-2 py-1 text-sm hover:bg-ink/10" onClick={() => ask(p)}>Point at {p.item ? "the thing by the wall" : `the ${p.fixture}`}{p.item ? ` (${p.x},${p.y})` : ""}</button>
              ))}
              <button className="px-2 py-1 text-sm underline" onClick={() => setTalking(null)}>Step back</button>
            </div>
          </div>
        )}
        {lane && (
          <div className="space-y-2 border-2 border-ink bg-paper p-3">
            <p>You stand in the doorway. Nearby, other doors:</p>
            <div className="flex flex-wrap gap-2">
              {neighbours.map((n, i) => <button key={n.id} className="border border-ink px-2 py-1 text-sm hover:bg-ink/10" onClick={() => { setLane(false); if (n.kind === "shelter") setBuildingId(n.id); else note(`A ${n.kind === "workshop" ? "building with work noises" : "larger building"} stands ${i + 1 > 2 ? "further off" : "close by"}. You did not go in.`); }}>{["The door opposite", "The door to the left", "The door to the right", "A door further on", "A distant door"][i]}{n.kind !== "shelter" ? " (not a house)" : ""}</button>)}
              <button className="px-2 py-1 text-sm underline" onClick={() => setLane(false)}>Go back inside</button>
            </div>
          </div>
        )}
      </section>
      <aside className="space-y-2 border-l-2 border-ink/30 pl-3">
        <p className="label">Field notes</p>
        {notes.length === 0 && <p className="text-sm text-ink/60">Nothing written yet. Look at things; ask the people here.</p>}
        <ol className="space-y-2 text-sm">{notes.map(n => <li key={n.at}><span className="text-vermilion">#{n.at}</span> {n.text}</li>)}</ol>
      </aside>
    </div>
  );
}
