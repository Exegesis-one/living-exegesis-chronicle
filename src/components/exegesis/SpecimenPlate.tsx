import type { FaunaGenes, FloraGenes, Lineage } from '@/lib/species';
import { skewSpecimen, type PerceptionProfile } from '@/lib/perception';

/** Woodblock specimen plate: slot shapes stretched by the lineage's morph ratios, in the four inks. */
export function SpecimenPlate({ l: original, size = 120, perception }: { l: Lineage; size?: number; perception?: PerceptionProfile | undefined }) {
  const l = perception ? skewSpecimen(original, perception) : original;
  const scale = 1 / Math.max(1, l.morph.length, l.morph.height, l.morph.limb, l.morph.tail, l.morph.head, l.morph.bloom);
  return <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${perception ? 'Remembered' : 'Physical'} plate of the ${l.name}`} data-distortion={perception?.distortion.toFixed(2)} className="block max-w-full shrink-0">
    <rect x="1" y="1" width="98" height="98" className="fill-paper stroke-ink" strokeWidth="1.2" />
    <line x1="6" x2="94" y1="86" y2="86" className="stroke-ink/40" strokeWidth="0.5" />
    <g transform={`translate(${50 * (1 - scale)} ${86 * (1 - scale)}) scale(${scale})`}>{l.kind === 'fauna' ? <Beast g={l.genes as FaunaGenes} m={l.morph} skew={perception?.mythic ?? false} /> : <Plant g={l.genes as FloraGenes} m={l.morph} />}</g>
    {l.domestic && <circle cx="90" cy="10" r="3" className="fill-vermilion" />}
  </svg>;
}

const INK = 'fill-ink stroke-ink', HOLLOW = 'fill-paper stroke-ink';

function Beast({ g, m, skew }: { g: FaunaGenes; m: Lineage['morph']; skew: boolean }) {
  const L = 22 * m.length, H = 12 * m.girth, cx = 48, cy = 58 - (g.wings !== 'none' ? 6 : 0);
  const legLen = 16 * m.limb, hs = 7 * m.head, hx = cx + L + hs * 0.6, hy = cy - H * 0.4;
  const legCount = { none: 0, two: 2, four: 4, six: 6, eight: 8 }[g.legs];
  const body = (() => {
    if (g.body === 'segmented') { const n = Math.max(2, g.segments); return Array.from({ length: n }, (_, i) => <ellipse key={i} cx={cx - L + (i + 0.5) * (2 * L / n)} cy={cy} rx={L / n + 1} ry={H * (0.8 + 0.2 * Math.sin(i))} className={i % 2 ? INK : HOLLOW} strokeWidth="1.2" />); }
    if (g.body === 'serpentine') return <path d={`M${cx - L - 10} ${cy + 6} q${L * 0.5} ${-H * 2} ${L} 0 t${L} 0 t${L * 0.6} ${-H * 0.6}`} fill="none" className="stroke-ink" strokeWidth={H * 0.7} strokeLinecap="round" />;
    if (g.body === 'shelled') return <><path d={`M${cx - L} ${cy + H * 0.6} Q${cx} ${cy - H * 2.4} ${cx + L} ${cy + H * 0.6}Z`} className={HOLLOW} strokeWidth="1.5" />{[0.3, 0.6].map(k => <path key={k} d={`M${cx - L * k} ${cy + H * 0.5} Q${cx} ${cy - H * 2.2 * k} ${cx + L * k} ${cy + H * 0.5}`} fill="none" className="stroke-ink" strokeWidth="0.8" />)}</>;
    return <ellipse cx={cx} cy={cy} rx={g.body === 'round' ? L * 0.75 : L} ry={g.body === 'round' ? H * 1.25 : H} className={HOLLOW} strokeWidth="1.5" />;
  })();
  const cover = () => {
    const marks = [];
    for (let i = 0; i < 9; i++) {
      const x = cx - L * 0.7 + i * (L * 1.4 / 8), y = cy - H * 0.3 + (i % 2) * H * 0.4;
      if (g.covering === 'fur') marks.push(<path key={i} d={`M${x} ${y}l2 -3`} className="stroke-ink" strokeWidth="0.7" />);
      if (g.covering === 'feather') marks.push(<path key={i} d={`M${x - 2} ${y}q2 -3 4 0`} fill="none" className="stroke-indigo" strokeWidth="0.8" />);
      if (g.covering === 'scale') marks.push(<path key={i} d={`M${x - 1.5} ${y}q1.5 2 3 0`} fill="none" className="stroke-ink" strokeWidth="0.7" />);
      if (g.covering === 'plate') marks.push(<line key={i} x1={x} x2={x} y1={y - 3} y2={y + 3} className="stroke-ink" strokeWidth="0.9" />);
    }
    return g.body === 'serpentine' ? null : marks;
  };
  const tail = () => {
    const tx = cx - L, ty = cy, tl = 16 * m.tail;
    if (g.tail === 'plume') return <path d={`M${tx} ${ty} q${-tl} ${-tl * 0.8} ${-tl * 0.6} ${-tl * 1.4} q${tl * 0.1} ${tl * 0.6} ${tl * 0.6} ${tl * 1.4}Z`} className={INK} strokeWidth="0.8" />;
    if (g.tail === 'stinger') return <path d={`M${tx} ${ty} q${-tl * 0.8} ${-tl * 0.2} ${-tl * 0.6} ${-tl} l-2 4 m2 -4 l3 3`} fill="none" className="stroke-vermilion" strokeWidth="1.6" />;
    if (g.tail === 'whip') return <path d={`M${tx} ${ty} q${-tl * 0.6} ${tl * 0.6} ${-tl * 1.2} 0`} fill="none" className="stroke-ink" strokeWidth="1.4" />;
    if (g.tail === 'fan') return <path d={`M${tx} ${ty} l${-tl} ${-tl * 0.5} l0 ${tl} Z`} className={HOLLOW} strokeWidth="1.2" />;
    return null;
  };
  const eyes = () => {
    const n = { pair: 1, four: 2, six: 3, single: 1, stalked: 1 }[g.eyes];
    return Array.from({ length: n }, (_, i) => g.eyes === 'stalked'
      ? <g key={i}><line x1={hx} y1={hy - hs * 0.5} x2={hx + 2} y2={hy - hs * 1.6} className="stroke-ink" strokeWidth="0.8" /><circle cx={hx + 2} cy={hy - hs * 1.6} r="1.4" className={INK} /></g>
      : <circle key={i} cx={hx + hs * 0.2 + i * 2.2} cy={hy - hs * 0.25 - (i % 2)} r={g.eyes === 'single' ? 2 : 1.1} className={INK} />);
  };
  const mouth = () => {
    const mx = hx + hs, my = hy + hs * 0.2;
    if (g.mouth === 'beak') return <path d={`M${mx - 1} ${my - 2} l${6 * m.head} 2 l${-6 * m.head} 2Z`} className="fill-vermilion stroke-ink" strokeWidth="0.6" />;
    if (g.mouth === 'proboscis') return <path d={`M${mx} ${my} q6 2 7 9`} fill="none" className="stroke-ink" strokeWidth="1" />;
    if (g.mouth === 'mandible') return <path d={`M${mx} ${my - 2} q4 0 4 3 M${mx} ${my + 2} q4 0 4 -3`} fill="none" className="stroke-ink" strokeWidth="1.1" />;
    if (g.mouth === 'filter') return <path d={`M${mx - 1} ${my} h3 m-3 1.5 h3`} className="stroke-ink" strokeWidth="0.7" />;
    if (skew) return <path d={`M${mx-3} ${my} l2 6 l2 -6 l2 5 l2 -5`} className="fill-vermilion stroke-vermilion" strokeWidth="0.8"/>;
    return <path d={`M${mx - 3} ${my + 1} l1 1.5 l1 -1.5 l1 1.5 l1 -1.5`} fill="none" className="stroke-ink" strokeWidth="0.6" />;
  };
  const ornament = () => {
    if (g.ornament === 'horns') return <path d={`M${hx - 1} ${hy - hs} q-2 -7 -6 -8 M${hx + 2} ${hy - hs} q1 -7 5 -8`} fill="none" className="stroke-ink" strokeWidth="1.4" />;
    if (g.ornament === 'antlers') return <path d={`M${hx} ${hy - hs} v-8 m0 3 l-4 -3 m4 -1 l4 -4 m-4 -2 l-3 -3`} fill="none" className="stroke-ink" strokeWidth="1.1" />;
    if (g.ornament === 'frill') return <path d={`M${hx - hs} ${hy + hs} q${-hs * 0.4} ${-hs * 1.4} ${hs * 0.6} ${-hs * 1.8}`} fill="none" className="stroke-vermilion" strokeWidth="2" />;
    if (g.ornament === 'spines') return <>{[0, 1, 2, 3].map(i => <path key={i} d={`M${cx - L * 0.6 + i * L * 0.4} ${cy - H} l1.5 -4 l1.5 4`} className={INK} strokeWidth="0.5" />)}</>;
    return null;
  };
  const head = g.head === 'wedge' ? <path d={`M${hx - hs} ${hy - hs * 0.7} L${hx + hs * 1.2} ${hy} L${hx - hs} ${hy + hs * 0.7}Z`} className={HOLLOW} strokeWidth="1.3" />
    : g.head === 'crested' ? <><circle cx={hx} cy={hy} r={hs} className={HOLLOW} strokeWidth="1.3" /><path d={`M${hx - hs * 0.6} ${hy - hs} q${hs * 0.4} ${-hs * 1.2} ${hs * 1.4} ${-hs * 0.8}`} fill="none" className="stroke-vermilion" strokeWidth="1.4" /></>
    : <ellipse cx={hx} cy={hy} rx={g.head === 'broad' ? hs * 1.25 : g.head === 'small' ? hs * 0.7 : hs} ry={g.head === 'small' ? hs * 0.7 : hs * 0.9} className={HOLLOW} strokeWidth="1.3" />;
  const wings = g.wings === 'none' ? null : <path d={`M${cx - L * 0.3} ${cy - H * 0.6} q${L * 0.2} ${-22 * m.limb} ${L * 0.9} ${-18 * m.limb} q${-L * 0.2} ${10} ${-L * 0.4} ${16 * m.limb}Z`} className={g.wings === 'gauze' ? 'fill-indigo/20 stroke-indigo' : g.wings === 'membrane' ? 'fill-ink/70 stroke-ink' : HOLLOW} strokeWidth="1" />;
  return <g>
    {Array.from({ length: legCount }, (_, i) => { const x = cx - L * 0.7 + (i / Math.max(1, legCount - 1)) * L * 1.4, bend = i % 2 ? 3 : -3; return <path key={i} d={`M${x} ${cy + H * 0.5} l${bend} ${legLen * 0.55} l${-bend * 0.4} ${legLen * 0.45}`} fill="none" className="stroke-ink" strokeWidth="1.3" />; })}
    {tail()}{body}{cover()}{wings}
    {g.body !== 'serpentine' && <line x1={cx + L * 0.8} y1={cy - H * 0.2} x2={hx - hs * 0.6} y2={hy} className="stroke-ink" strokeWidth={H * 0.5} strokeLinecap="round" />}
    {head}{eyes()}{mouth()}{ornament()}
  </g>;
}

function Plant({ g, m }: { g: FloraGenes; m: Lineage['morph'] }) {
  const ground = 86, x = 50;
  const tall = { tree: 66, shrub: 40, herb: 34, vine: 58, rosette: 10 }[g.habit] * m.height;
  const top = ground - tall, ls = 6 * m.leaf, bs = 4 * m.bloom;
  const roots = (() => {
    if (g.root === 'tap') return <path d={`M${x} ${ground} v10 M${x} ${ground + 4} l-4 4 M${x} ${ground + 6} l3 4`} fill="none" className="stroke-ink" strokeWidth="1" />;
    if (g.root === 'bulb') return <><ellipse cx={x} cy={ground + 5} rx="5" ry="4" className={HOLLOW} strokeWidth="1" /><path d={`M${x - 3} ${ground + 9} l-2 3 M${x} ${ground + 9} v3 M${x + 3} ${ground + 9} l2 3`} className="stroke-ink" strokeWidth="0.6" /></>;
    if (g.root === 'rhizome') return <path d={`M${x - 20} ${ground + 4} q20 -3 40 0 M${x - 10} ${ground + 3} v6 M${x + 12} ${ground + 3} v6`} fill="none" className="stroke-ink" strokeWidth="1.1" />;
    if (g.root === 'stilt') return <path d={`M${x - 8} ${ground} q4 -10 8 -12 q4 2 8 12 M${x - 4} ${ground} q2 -6 4 -8`} fill="none" className="stroke-ink" strokeWidth="1.2" />;
    return <path d={`M${x} ${ground} l-6 8 M${x} ${ground} l-2 9 M${x} ${ground} l2 9 M${x} ${ground} l6 8`} className="stroke-ink" strokeWidth="0.6" />;
  })();
  const stemW = g.habit === 'tree' ? 4 * m.girth : g.stem === 'succulent' ? 3.5 : 1.3;
  const stemPath = g.habit === 'vine' ? `M${x} ${ground} q-14 ${-tall * 0.3} 0 ${-tall * 0.5} q14 ${-tall * 0.2} 0 ${-tall * 0.5}` : `M${x} ${ground} V${top}`;
  const leaf = (lx: number, ly: number, ang: number, k: number) => {
    const t = `translate(${lx} ${ly}) rotate(${ang})`;
    if (g.leaf === 'needle') return <path key={k} transform={t} d={`M0 0 l${ls * 1.4} 0 M0 0 l${ls * 1.2} -2 M0 0 l${ls * 1.2} 2`} className="stroke-ink" strokeWidth="0.6" />;
    if (g.leaf === 'frond') return <path key={k} transform={t} d={`M0 0 L${ls * 2} 0 ${Array.from({ length: 5 }, (_, i) => `M${(i + 1) * ls * 0.35} 0 l1 -2.5 M${(i + 1) * ls * 0.35} 0 l1 2.5`).join(' ')}`} className="stroke-ink" strokeWidth="0.6" />;
    if (g.leaf === 'lobed') return <path key={k} transform={t} d={`M0 0 q${ls * 0.5} ${-ls * 0.6} ${ls * 0.7} 0 q${ls * 0.3} ${-ls * 0.6} ${ls * 0.7} 0 q${ls * 0.3} ${-ls * 0.4} ${ls * 0.5} 0 q${-ls} ${ls * 0.8} ${-ls * 1.9} 0Z`} className={HOLLOW} strokeWidth="0.7" />;
    if (g.leaf === 'round') return <circle key={k} transform={t} cx={ls * 0.8} cy="0" r={ls * 0.6} className={HOLLOW} strokeWidth="0.7" />;
    return <path key={k} transform={t} d={`M0 0 q${ls} ${-ls * 0.4} ${ls * 2} 0 q${-ls} ${ls * 0.4} ${-ls * 2} 0Z`} className={INK} strokeWidth="0.5" />;
  };
  const leaves = [];
  if (g.habit === 'rosette') for (let i = 0; i < 8; i++) leaves.push(leaf(x, ground - 2, -180 + i * 22.5 + 11, i));
  else {
    const n = g.habit === 'tree' ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const y = ground - tall * (0.3 + 0.7 * i / n), side = g.arrangement === 'alternate' ? (i % 2 ? 1 : -1) : 1;
      leaves.push(leaf(x, y, side > 0 ? -25 : -155, i * 3));
      if (g.arrangement !== 'alternate') leaves.push(leaf(x, y, -155, i * 3 + 1));
      if (g.arrangement === 'whorled') leaves.push(leaf(x, y, -90, i * 3 + 2));
    }
  }
  const crown = g.habit === 'tree' ? <ellipse cx={x} cy={top + 10} rx={22 * m.leaf} ry={14 * m.height} className="fill-ink/10 stroke-ink" strokeWidth="0.8" strokeDasharray="2 1" /> : null;
  const bloom = (bx: number, by: number, k: number) => {
    if (g.bloom === 'star') return <path key={k} d={Array.from({ length: 5 }, (_, i) => { const a = i * 72 * Math.PI / 180; return `M${bx} ${by} l${Math.cos(a) * bs} ${Math.sin(a) * bs}`; }).join(' ')} className="stroke-vermilion" strokeWidth="1.4" />;
    if (g.bloom === 'bell') return <path key={k} d={`M${bx - bs * 0.6} ${by} q0 ${bs * 1.4} ${bs * 0.6} ${bs * 1.4} q${bs * 0.6} 0 ${bs * 0.6} ${-bs * 1.4}Z`} className="fill-indigo stroke-ink" strokeWidth="0.5" />;
    if (g.bloom === 'spike') return <g key={k}>{[0, 1, 2, 3].map(i => <circle key={i} cx={bx} cy={by - i * bs * 0.7} r={bs * 0.35} className="fill-vermilion" />)}</g>;
    if (g.bloom === 'umbel') return <g key={k}>{[-2, -1, 0, 1, 2].map(i => <g key={i}><line x1={bx} y1={by + bs} x2={bx + i * bs * 0.7} y2={by} className="stroke-ink" strokeWidth="0.4" /><circle cx={bx + i * bs * 0.7} cy={by} r="0.9" className="fill-paper stroke-ink" strokeWidth="0.4" /></g>)}</g>;
    return null;
  };
  const fruit = (fx: number, fy: number, k: number) => {
    if (g.fruit === 'berry') return <g key={k}>{[0, 1, 2].map(i => <circle key={i} cx={fx + i * 1.6} cy={fy + (i % 2) * 1.5} r="1.2" className="fill-vermilion" />)}</g>;
    if (g.fruit === 'pod') return <path key={k} d={`M${fx} ${fy} q4 2 7 6`} fill="none" className="stroke-ink" strokeWidth="1.8" />;
    if (g.fruit === 'nut') return <ellipse key={k} cx={fx} cy={fy} rx="1.6" ry="2" className={INK} />;
    if (g.fruit === 'cone') return <path key={k} d={`M${fx - 1.6} ${fy} l1.6 5 l1.6 -5Z M${fx - 1} ${fy + 1.5} h2 M${fx - 0.6} ${fy + 3} h1.2`} className={HOLLOW} strokeWidth="0.5" />;
    return <rect key={k} x={fx - 1.3} y={fy - 1.8} width="2.6" height="3.6" rx="1" className={HOLLOW} strokeWidth="0.6" />;
  };
  return <g>
    {roots}{crown}
    <path d={stemPath} fill="none" className="stroke-ink" strokeWidth={stemW} strokeLinecap="round" />
    {g.stem === 'ringed' && Array.from({ length: 5 }, (_, i) => <line key={i} x1={x - 2} x2={x + 2} y1={ground - tall * (i + 1) / 6} y2={ground - tall * (i + 1) / 6} className="stroke-ink" strokeWidth="0.6" />)}
    {g.stem === 'thorned' && Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x} ${ground - tall * (i + 1) / 7} l${i % 2 ? 2.5 : -2.5} -1.5`} className="stroke-ink" strokeWidth="0.6" />)}
    {leaves}
    {g.bloom !== 'none' && (g.habit === 'rosette' ? bloom(x, ground - 14 * m.bloom, 0) : [bloom(x, top - 1, 0), bloom(x + 10, top + tall * 0.25, 1)])}
    {[fruit(x - 12, top + tall * 0.35, 0), fruit(x + 12, top + tall * 0.45, 1)]}
  </g>;
}
