import type { Place } from "@/lib/game-types";
import { hash, rng } from "@/lib/library";

/** World or local map rendered as a woodblock chart. Points persist as they are discovered. */
export function AtlasMap({
  places, current, title, onSelect, selected,
}: { places: Place[]; current: string; title: string; onSelect?: (p: Place) => void; selected?: string | undefined }) {
  const r = rng(hash(title));
  const coast = Array.from({ length: 11 }, (_, i) => `${i * 10},${70 + r() * 18}`).join(" L");
  const byName = new Map(places.map((p) => [p.name, p]));
  return (
    <svg viewBox="0 0 100 100" className="w-full border border-ink/50 bg-paper" role="img" aria-label={title}>
      <defs>
        <pattern id="waves" width="6" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 3 Q1.5 0 3 3 T6 3" fill="none" stroke="var(--paper)" strokeWidth="0.25" opacity="0.5" />
        </pattern>
      </defs>
      <path d={`M0,100 L${coast} L100,100 Z`} fill="var(--ink)" />
      <path d={`M0,100 L${coast} L100,100 Z`} fill="url(#waves)" />
      {Array.from({ length: 4 }, (_, i) => (
        <rect key={i} x={-10} y={15 + i * 18} width={70} height={2.2} fill="var(--paper-deep)" opacity={0.7} className="fog-drift" style={{ animationDelay: `${i * -4}s` }} />
      ))}
      {places.map((p) => {
        const parent = p.parent ? byName.get(p.parent) : undefined;
        return parent ? (
          <line key={`l${p.name}`} x1={p.x} y1={p.y} x2={parent.x} y2={parent.y} stroke="var(--indigo)" strokeWidth={0.4} strokeDasharray="1 1" />
        ) : null;
      })}
      {places.map((p) => {
        const isCur = p.name === current;
        const isSel = p.name === selected;
        const size = p.scale === "region" ? 3.2 : p.scale === "city" ? 2.4 : 1.6;
        return (
          <g key={p.name} onClick={() => onSelect?.(p)} className="cursor-pointer">
            {p.scale === "region" ? (
              <circle cx={p.x} cy={p.y} r={size + 3} fill="none" stroke="var(--indigo)" strokeWidth={0.4} />
            ) : null}
            <rect x={p.x - size / 2} y={p.y - size / 2} width={size} height={size}
              fill={isCur ? "var(--vermilion)" : "var(--ink)"} stroke={isSel ? "var(--vermilion)" : "var(--paper)"} strokeWidth={0.4}
              transform={`rotate(45 ${p.x} ${p.y})`} />
            <text x={p.x + size + 0.8} y={p.y + 1} fontSize={p.scale === "region" ? 3.4 : 2.6}
              fill={p.y > 70 ? "var(--paper)" : "var(--ink)"} fontFamily="var(--font-display)">{p.name}</text>
          </g>
        );
      })}
      {places.length === 0 ? (
        <text x={50} y={45} textAnchor="middle" fontSize={3.5} fill="var(--muted-foreground)" fontFamily="var(--font-display)">terra incognita</text>
      ) : null}
      <text x={3} y={6} fontSize={3} fill="var(--vermilion)" fontFamily="var(--font-display)" letterSpacing={0.6}>{title.toUpperCase()}</text>
    </svg>
  );
}

/** Procedural floor plan for a single building. */
export function BuildingPlan({ name }: { name: string }) {
  const r = rng(hash(name) ^ 0x9e37);
  const rooms = Array.from({ length: 4 + Math.floor(r() * 4) }, () => ({
    x: 8 + Math.floor(r() * 6) * 12, y: 8 + Math.floor(r() * 4) * 14, w: 12 + Math.floor(r() * 2) * 12, h: 14,
  }));
  const secret = rooms[Math.floor(r() * rooms.length)]!;
  return (
    <svg viewBox="0 0 100 70" className="w-full border border-ink/40 bg-paper" role="img" aria-label={`Plan of ${name}`}>
      <rect x={6} y={6} width={88} height={58} fill="none" stroke="var(--ink)" strokeWidth={1.2} />
      {rooms.map((rm, i) => (
        <rect key={i} x={rm.x} y={rm.y} width={rm.w} height={rm.h} fill="var(--paper-deep)" stroke="var(--ink)" strokeWidth={0.5} />
      ))}
      <rect x={secret.x + 2} y={secret.y + 2} width={secret.w - 4} height={secret.h - 4} fill="none" stroke="var(--vermilion)" strokeWidth={0.5} strokeDasharray="1 1" />
      <line x1={46} y1={64} x2={54} y2={64} stroke="var(--paper)" strokeWidth={1.6} />
    </svg>
  );
}
