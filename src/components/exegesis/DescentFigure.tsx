import type { CharacterCard } from '@/lib/amnesiac';

// Quantitative body geometry from saved descent, without a race/clothing catalogue.
// No garment is shown unless a later material acquisition actually supplies it.
export function DescentFigure({ c }: { c: CharacterCard }) {
  const t = c.descent?.morphology;
  if (!t) return null;
  const segments = 2 + Math.floor(t.cohesion * 5), width = 18 + t.size * 12;
  const reach = 20 + t.manipulation * 20;
  return <svg viewBox="-70 -90 140 240" className="w-full bg-paper-deep" role="img" aria-label="Figure from inherited biological descent">
    <g fill="none" stroke="var(--ink)" strokeWidth="1.5">
      <path d="M 0 -55 Q 8 20 0 115" />
      {Array.from({ length: segments }, (_, i) => {
        const y = -35 + i * 24, radius = width * (1 - Math.abs(i - 1) * 0.06);
        return <g key={i}><ellipse cx="0" cy={y} rx={radius} ry={16} />
          <path d={`M ${-radius} ${y} Q ${-reach} ${y + 5} ${-reach - 5} ${y + 20} M ${radius} ${y} Q ${reach} ${y + 5} ${reach + 5} ${y + 20}`} />
          {t.flexibility < 0.5 && <path d={`M ${-radius + 4} ${y - 5} L ${radius - 4} ${y + 5}`} />}</g>;
      })}
      <ellipse cx="0" cy="-62" rx={15 + t.sensing * 6} ry={18} />
      <g stroke="var(--indigo)">{Array.from({ length: 2 + Math.floor(t.sensing * 4) }, (_, i) => <circle key={i} cx={-12 + i * 8} cy="-65" r="2.5" />)}</g>
      <path d={`M -8 -50 Q 0 ${-42 - t.flexibility * 6} 8 -50`} stroke="var(--vermilion)" />
      <path d="M -9 -77 Q -18 -93 -27 -85 M 9 -77 Q 18 -93 27 -85" />
    </g>
  </svg>;
}