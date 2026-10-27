import { characterName, type AmnesiacState } from '@/lib/amnesiac';
import { activityOf } from '@/lib/pastime';
import { hash } from '@/lib/library';

/** Gathering spots around a settlement's site, in atlas units. */
const SPOTS: Record<string, [number, number]> = {
  'the board': [-2.2, 1.6], 'the fence': [2.4, 1.2], 'the hearth': [-1.4, -1.2], 'the path': [0, 2.8], 'the well': [1.6, -1.4],
};

/** Street-level animated layer shown at deep zoom: residents gather by what they are doing. */
export function TownLife({ s, onPerson }: { s: AmnesiacState; onPerson?: ((id: string) => void) | undefined }) {
  const w = s.world;
  if (!w) return null;
  return <g data-testid="town-life">{w.communities.map(c => {
    const site = w.infill.find(i => i.id === c.siteId);
    if (!site) return null;
    const people = s.characters.filter(x => c.residents.includes(x.id)).slice(0, 24);
    const groups = new Map<string, typeof people>();
    for (const p of people) { const a = activityOf(s, p); const key = a.working ? `work:${p.id}` : a.place; groups.set(key, [...(groups.get(key) ?? []), p]); }
    return <g key={c.id} transform={`translate(${site.x} ${site.y})`}>
      <circle cx={SPOTS['the well']![0]} cy={SPOTS['the well']![1]} r="0.3" fill="none" className="stroke-indigo" strokeWidth="0.08" />
      <rect x={SPOTS['the board']![0] - 0.35} y={SPOTS['the board']![1] - 0.2} width="0.7" height="0.4" className="fill-paper stroke-ink" strokeWidth="0.05" />
      {[...groups.entries()].map(([key, members]) => {
        const h = hash(key + c.id) >>> 0;
        const base: [number, number] = key.startsWith('work:') ? [((h % 70) / 10) - 3.5, (((h >>> 8) % 50) / 10) - 2.5] : SPOTS[key] ?? [0, 0];
        const talking = members.length > 1;
        return <g key={key}>
          {talking && <text x={base[0]} y={base[1] - 0.9} textAnchor="middle" fontSize="0.45" className="fill-vermilion font-display">
            …<animate attributeName="opacity" values="0;1;0" dur={`${2 + (h % 3)}s`} repeatCount="indefinite" />
          </text>}
          {members.map((p, i) => {
            const a = activityOf(s, p), ph = hash(p.id) >>> 0;
            const ox = base[0] + (i - (members.length - 1) / 2) * 0.45, oy = base[1] + (i % 2) * 0.15;
            const walk = key === 'the path';
            return <g key={p.id} role="button" aria-label={`${characterName(p, 0)}, ${a.doing}`} className="cursor-pointer"
              onClick={e => { e.stopPropagation(); onPerson?.(p.id); }}>
              <title>{characterName(p, 0)} — {a.doing}</title>
              <g transform={`translate(${ox} ${oy})`}>
                <g>
                  {walk
                    ? <animateTransform attributeName="transform" type="translate" values="-1.2 0;1.2 0;-1.2 0" dur={`${8 + (ph % 5)}s`} repeatCount="indefinite" />
                    : <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${talking ? -0.08 : -0.03};0 0`} dur={`${1.2 + (ph % 10) / 10}s`} repeatCount="indefinite" />}
                  <circle cy="-0.45" r="0.12" className={a.working ? 'fill-indigo' : 'fill-ink'} />
                  <path d="M0 -0.33 L0 0.05 M-0.15 -0.2 L0.15 -0.2 M0 0.05 L-0.12 0.3 M0 0.05 L0.12 0.3" className={a.working ? 'stroke-indigo' : 'stroke-ink'} strokeWidth="0.06" fill="none" />
                </g>
              </g>
            </g>;
          })}
        </g>;
      })}
    </g>;
  })}</g>;
}
