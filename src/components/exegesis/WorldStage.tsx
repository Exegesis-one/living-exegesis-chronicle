import { useEffect, useMemo, useRef, useState } from "react";
import type { AmnesiacState } from "@/lib/amnesiac";
import { compileRoom, gaze, laneFrom, openingBuilding, protagonistOf, testimony, type RoomOccupant, type RoomProp } from "@/lib/room-projection";
import { resolveDrop, type Spot } from "@/lib/cottage-ground";
import { groundOf, cellX, cellFeet, STAGE_W, STAGE_H } from "@/lib/world-ground";
import { dollOf } from "@/lib/world-doll";
import { PaperDoll } from "./CottageArt";

const v = (n: string) => `var(--${n})`;
const L = v("toca-line");
const FLOOR = { turf: "toca-moss", plank: "toca-floor", flag: "toca-iron", sand: "toca-mustard" } as const;

function Fixture({ p }: { p: RoomProp }) {
  const x = cellX(p.x), y = cellFeet(p.y);
  const s = { stroke: L, strokeWidth: 3, strokeLinejoin: "round" as const };
  switch (p.fixture) {
    case "hearth": return <g><rect x={x - 55} y={120} width={110} height={95} rx={18} fill={v("toca-iron")} {...s} /><rect x={x - 35} y={160} width={70} height={50} rx={12} fill={L} /><path d={`M${x - 20} 205 Q${x - 10} 165 ${x} 190 Q${x + 12} 160 ${x + 22} 205 Z`} fill={v("toca-fire")} /></g>;
    case "window": return <g><rect x={x - 45} y={55} width={90} height={70} rx={14} fill={v("toca-sky")} {...s} /><path d={`M${x} 55 V125 M${x - 45} 90 H${x + 45}`} {...s} /></g>;
    case "door": return <g><rect x={x - 40} y={STAGE_H - 30} width={80} height={30} rx={8} fill={v("toca-wood-dark")} {...s} /></g>;
    case "bed": return <g><rect x={x - 60} y={y - 40} width={120} height={45} rx={14} fill={v("toca-plum")} {...s} /><rect x={x - 55} y={y - 50} width={40} height={20} rx={8} fill={v("toca-white")} {...s} /></g>;
    case "bench": return <g><rect x={x - 70} y={y - 30} width={140} height={18} rx={8} fill={v("toca-wood")} {...s} /><path d={`M${x - 55} ${y - 12} V${y} M${x + 55} ${y - 12} V${y}`} {...s} strokeWidth={6} /></g>;
    case "shelf": return <g><rect x={x - 10} y={90} width={70} height={10} rx={4} fill={v("toca-wood")} {...s} /><rect x={x} y={68} width={14} height={22} fill={v("toca-teal")} {...s} /><rect x={x + 20} y={72} width={14} height={18} fill={v("toca-mustard")} {...s} /></g>;
  }
  return null;
}

function Thing({ p }: { p: RoomProp }) {
  const x = cellX(p.x), y = p.y === 0 ? 205 : cellFeet(p.y);
  const s = { stroke: L, strokeWidth: 3 };
  const k = p.item?.kind;
  if (k === "tool") return <g><rect x={x - 4} y={y - 80} width={8} height={70} rx={3} fill={v("toca-wood")} {...s} /><path d={`M${x - 14} ${y - 12} H${x + 14} L${x + 10} ${y + 4} H${x - 10} Z`} fill={v("toca-iron")} {...s} /></g>;
  if (k === "weapon") return <rect x={x - 4} y={y - 70} width={8} height={68} rx={3} fill={v("toca-iron")} {...s} />;
  if (k === "provision") return <ellipse cx={x} cy={y - 16} rx={22} ry={18} fill={v("toca-mustard")} {...s} />;
  if (k === "armor") return <rect x={x - 18} y={y - 44} width={36} height={40} rx={10} fill={v("toca-wood-dark")} {...s} />;
  return <circle cx={x} cy={y - 14} r={12} fill={v("toca-teal")} {...s} />;
}

type Talk = { who: RoomOccupant; lines: string[] };

export function WorldStage({ state }: { state: AmnesiacState }) {
  const [buildingId, setBuildingId] = useState(() => openingBuilding(state)?.id ?? "");
  const room = useMemo(() => compileRoom(state, buildingId), [state, buildingId]);
  const ground = useMemo(() => room ? groundOf(room) : null, [room]);
  const me = protagonistOf(state);
  const myDoll = useMemo(() => me ? dollOf(state, me, true) : null, [state, me]);
  const dolls = useMemo(() => new Map(room?.occupants.map(o => [o.id, dollOf(state, o.card)]) ?? []), [state, room]);
  const [at, setAt] = useState<Spot | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [refusal, setRefusal] = useState("");
  const [talk, setTalk] = useState<Talk | null>(null);
  const [lane, setLane] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const note = (t: string) => setNotes(n => n.includes(t) ? n : [...n, t]);
  useEffect(() => { setAt(ground?.spots.find(s => s.id === "door") ?? ground?.spots[0] ?? null); setTalk(null); setLane(false); }, [ground]);

  if (!room || !ground || !myDoll || !at) return <p className="p-8">There is no finished house in this world yet for the Scholar to wake in.</p>;

  const toSvg = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) * STAGE_W / r.width, y: (e.clientY - r.top) * STAGE_H / r.height }; };
  const drop = (p: { x: number; y: number }) => {
    const r = resolveDrop(ground, p.x, p.y - 30, 70);
    if ("refused" in r) { setRefusal(r.refused); return; }
    setRefusal(""); setAt(r.spot);
    if (r.spot.exit) { setLane(true); return; }
    const near = room.occupants.find(o => Math.hypot(cellX(o.x) - r.spot.x, cellFeet(o.y) - 90 - r.spot.y) < 110);
    if (near) setTalk({ who: near, lines: [] });
  };
  const ask = (p: RoomProp) => { if (!talk) { note(gaze(p, room.terrain)); return; } const lines = testimony(state, talk.who, p); setTalk({ ...talk, lines }); };
  const words = (line: string, who: string) => line.split(/(\s+)/).map((w, i) => /\s/.test(w) ? w : <button key={i} className="rounded px-0.5 hover:bg-[var(--toca-mustard)]" onClick={() => note(`${who} said “${w.replace(/[^\p{L}'-]/gu, "")}” — ${line}`)}>{w}</button>);
  const neighbours = laneFrom(state, buildingId);
  const pos = drag ?? at;

  return (
    <div className="mx-auto grid max-w-6xl gap-4 p-4 lg:grid-cols-[1fr_18rem]">
      <section className="space-y-3">
        <svg ref={svg} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="w-full touch-none select-none rounded-3xl border-4" style={{ borderColor: L }}
          onPointerMove={e => drag && setDrag(toSvg(e))} onPointerUp={e => { if (drag) { drop(toSvg(e)); setDrag(null); } }}>
          <rect width={STAGE_W} height={190} fill={v("toca-wall")} />
          <rect y={190} width={STAGE_W} height={STAGE_H - 190} fill={v(FLOOR[room.floor])} />
          <path d={`M0 190 H${STAGE_W}`} stroke={L} strokeWidth={3} />
          {room.props.filter(p => p.fixture).map(p => <g key={p.id} className="cursor-pointer" onClick={() => p.fixture === "door" ? note(gaze(p, room.terrain)) : ask(p)}><Fixture p={p} /></g>)}
          {room.props.filter(p => p.item).map(p => <g key={p.id} className="cursor-pointer" onClick={() => ask(p)}><Thing p={p} /></g>)}
          {drag && ground.spots.map(s => <ellipse key={s.id} cx={s.x} cy={s.y + 92} rx={22} ry={7} fill="none" stroke={v("toca-teal")} strokeWidth={3} />)}
          {drag && ground.refusals.slice(1).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill={v("vermilion")} opacity={0.18} />)}
          {room.occupants.map(o => { const d = dolls.get(o.id)!; return <g key={o.id} className="cursor-pointer" onClick={() => setTalk({ who: o, lines: [] })}><PaperDoll x={cellX(o.x)} y={cellFeet(o.y) - 90} doll={d} scale={0.8} /></g>; })}
          <g className="cursor-grab" onPointerDown={e => { setDrag(toSvg(e)); }}>
            {!drag && <rect x={at.x - 40} y={at.y - 60} width={80} height={160} fill="transparent" />}
            <PaperDoll x={pos.x} y={drag ? pos.y - 60 : pos.y} doll={myDoll} scale={0.8} sit={!drag && at.pose === "sit"} lifted={!!drag} />
          </g>
        </svg>
        <p className="label">Drag yourself anywhere the ground will hold · click people to listen, things to look</p>
        {refusal && <p className="rounded-xl border-2 p-2" style={{ borderColor: v("vermilion") }}>{refusal}</p>}
        {talk && (
          <div className="space-y-2 rounded-2xl border-4 bg-[var(--toca-white)] p-3" style={{ borderColor: L }}>
            <p className="font-display">{talk.who.name}</p>
            {talk.lines.length ? talk.lines.map(l => <p key={l}>“{words(l, talk.who.name)}”</p>) : <p className="opacity-70">They look up, waiting. Click something you can both see.</p>}
            <button className="text-sm underline" onClick={() => setTalk(null)}>Step back</button>
          </div>
        )}
        {lane && (
          <div className="space-y-2 rounded-2xl border-4 p-3" style={{ borderColor: L }}>
            <p>You stand in the doorway. Nearby, other doors:</p>
            <div className="flex flex-wrap gap-2">
              {neighbours.map((n, i) => <button key={n.id} className="rounded-full border-2 px-3 py-1 text-sm" style={{ borderColor: L }} onClick={() => { setLane(false); if (n.kind === "shelter") setBuildingId(n.id); else note(`A ${n.kind === "workshop" ? "building with work noises" : "larger building"} stands nearby. You did not go in.`); }}>{["The door opposite", "The door to the left", "The door to the right", "A door further on", "A distant door"][i]}{n.kind !== "shelter" ? " (not a house)" : ""}</button>)}
              <button className="text-sm underline" onClick={() => setLane(false)}>Stay inside</button>
            </div>
          </div>
        )}
      </section>
      <aside className="space-y-2">
        <p className="label">Field notes</p>
        {notes.length === 0 && <p className="text-sm opacity-60">Nothing written yet.</p>}
        <ol className="space-y-2 text-sm">{notes.map((n, i) => <li key={n}><span className="text-vermilion">#{i + 1}</span> {n}</li>)}</ol>
        <details className="text-xs opacity-80"><summary>Why you look like this</summary><ul>{myDoll.layers.map(l => <li key={l.slot + l.kind}>{l.kind}: {l.why}</li>)}</ul></details>
      </aside>
    </div>
  );
}
