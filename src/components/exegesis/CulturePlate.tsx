import type { GenesisFrame } from '@/lib/genesis-history';
import type { PositedBody } from '@/lib/sapient-body';
import { hash } from '@/lib/library';

/** What a recorded frame is a record of, in the order culture arrives: body, tools, signs, words, coordination, public thought, dwellings, accounts. */
export type Strand = 'tool' | 'sign' | 'word' | 'game' | 'thought' | 'dwelling' | 'account';
export const CULTURE_EPOCHS = ['Body and sensorium', 'Tools and material work', 'Signals and distinctions', 'Working language', 'Public thought and self-report', 'Native identification', 'Living accounts'];
export const isCulture = (f: GenesisFrame | undefined) => !!f && CULTURE_EPOCHS.includes(f.epoch);
export function strandOf(f: GenesisFrame): Strand | null {
  switch (f.epoch) {
    case 'Tools and material work': return 'tool';
    case 'Signals and distinctions': return 'sign';
    case 'Working language': return /coordination|sequence/.test(f.label) ? 'game' : 'word';
    case 'Public thought and self-report': return 'thought';
    case 'Native identification': return /form|coin|identif/.test(f.label) ? 'word' : 'dwelling';
    case 'Living accounts': return 'account';
    default: return null;
  }
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** The first sapient body, drawn from the posited body: hands, the mouth that feeds it, how it sees. */
export function Humanoid({ body }: { body: Pick<PositedBody, 'hands' | 'mouth' | 'darkSight'> }) {
  const eye = body.darkSight ? 4.2 : 2.4, mouth = body.mouth === 'teeth' ? 'M 44 38 h 12 M 46 38 v 3 M 50 38 v 3 M 54 38 v 3' : body.mouth === 'beak' ? 'M 46 36 L 58 40 L 46 43 Z' : 'M 45 39 q 5 5 10 0';
  return <svg viewBox="0 0 100 130" className="culture-humanoid" role="img" aria-label="The first sapient body" style={{ color: 'var(--indigo)' }}>
    <ellipse cx="50" cy="34" rx="15" ry="17" {...S} /><circle cx={44} cy={30} r={eye} fill="currentColor" /><circle cx={56} cy={30} r={eye} fill="currentColor" /><path d={mouth} {...S} strokeWidth={1.4} />
    <path d="M 50 51 L 50 86 M 50 58 L 30 76 M 50 58 L 70 76 M 50 86 L 36 120 M 50 86 L 64 120" {...S} />
    {body.hands && <><path d="M 30 76 l -4 6 M 30 76 l 0 7 M 30 76 l 4 5 M 70 76 l 4 6 M 70 76 l 0 7 M 70 76 l -4 5" {...S} strokeWidth={1.4} /></>}
  </svg>;
}

/** A wordless mark for one recorded step of culture. Shapes vary with the record's own identity; nothing is captioned. */
export function CulturePlate({ frame }: { frame: GenesisFrame }) {
  const k = strandOf(frame), h = hash(frame.id), u = (n: number) => ((h >>> n) & 15) / 15;
  let body: React.ReactNode;
  if (k === 'tool') { const len = 26 + u(0) * 22, edge = 6 + u(4) * 10, haft = u(8) > 0.4;
    body = <><path d={`M 50 ${90 - len} L ${50 - edge} ${100 - len} L 50 ${108 - len} L ${50 + edge} ${100 - len} Z`} {...S} fill="currentColor" fillOpacity={0.25} />{haft && <path d={`M 50 ${108 - len} L 50 98`} {...S} />}<path d="M 38 98 L 62 98" {...S} strokeWidth={1} /></>; }
  else if (k === 'sign') { const n = 2 + (h % 4);
    body = <>{Array.from({ length: n }, (_, i) => <path key={i} d={`M ${28 + i * (44 / n)} ${40 + u(i * 2) * 10} l ${(u(i + 3) - 0.5) * 14} ${24 + u(i + 5) * 22}`} {...S} />)}<circle cx={50} cy={30} r={5} {...S} /></>; }
  else if (k === 'word') { const n = 2 + (h % 3);
    body = <>{Array.from({ length: n }, (_, i) => <rect key={i} x={24 + i * (52 / n)} y={70 - (14 + u(i * 3) * 24)} width={52 / n - 6} height={14 + u(i * 3) * 24} rx={3} {...S} fill="currentColor" fillOpacity={0.18} />)}<path d="M 22 78 q 28 12 56 0" {...S} strokeWidth={1.2} /></>; }
  else if (k === 'game') { body = <>{Array.from({ length: 5 }, (_, i) => <circle key={i} cx={22 + i * 14} cy={50 + (u(i * 2) > 0.5 ? 14 : -14)} r={5} {...S} fill={i % 2 ? 'currentColor' : 'none'} />)}<path d="M 22 50 L 36 50 M 36 50 L 50 50 L 64 50 L 78 50" {...S} strokeWidth={1} strokeDasharray="2 4" /></>; }
  else if (k === 'thought') { body = <><path d="M 30 84 Q 30 30 50 30 Q 70 30 70 84 Z" {...S} fill="currentColor" fillOpacity={0.12} /><path d={`M 40 50 h 20 M 40 60 h ${12 + u(2) * 8} M 40 70 h 16`} {...S} strokeWidth={1.2} /></>; }
  else if (k === 'dwelling') { const roof = h % 3, w = 30 + u(0) * 16;
    body = <><path d={`M ${50 - w / 2} 90 V 62 ${roof === 0 ? `L 50 36 L ${50 + w / 2} 62` : roof === 1 ? `H ${50 + w / 2}` : `Q 50 30 ${50 + w / 2} 62`} V 90 Z`} {...S} fill="currentColor" fillOpacity={0.15} /><path d="M 46 90 V 76 h 8 V 90" {...S} strokeWidth={1.2} /></>; }
  else { const n = 1 + (h % 4); body = <><path d={`M 24 90 H 76 V 82 H 24 Z ${n > 1 ? 'M 28 82 V 74 H 72 V 82 ' : ''}${n > 2 ? 'M 32 74 V 66 H 68 V 74 ' : ''}${n > 3 ? 'M 36 66 V 58 H 64 V 66' : ''}`} {...S} fill="currentColor" fillOpacity={0.14} /><path d="M 40 70 h 20" {...S} strokeWidth={1} /></>; }
  return <svg viewBox="0 0 100 100" className="culture-plate" role="img" aria-label={k ?? 'record'} style={{ color: k === 'tool' ? 'var(--vermilion)' : k === 'dwelling' || k === 'account' ? 'var(--ink)' : 'var(--indigo)' }}>{body}</svg>;
}
