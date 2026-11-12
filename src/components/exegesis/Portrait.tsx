import type { CSSProperties, ReactNode } from 'react';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { FIGURE_OPTIONS, FIGURE_SLOTS, SLOT_LABEL, figureFor, setFigure, type FigureSlot } from '@/lib/portrait';
import { DescentFigure } from './DescentFigure';

// Paints only with the four-ink tokens; skin tones are the one data-driven exception.
const INK = ['var(--ink)', 'var(--indigo)', 'var(--vermilion)', 'var(--paper-deep)', 'var(--paper)'];
const HAIR = ['var(--ink)', 'var(--indigo)', 'var(--vermilion)', 'oklch(0.6 0.01 250)', 'var(--paper)'];
const IRIS = ['var(--ink)', 'var(--indigo)', 'oklch(0.62 0.13 70)', 'oklch(0.6 0.01 250)', 'oklch(0.5 0.1 150)'];
const f = (c: string): CSSProperties => ({ fill: c });
const st = (c: string, w = 1.2): CSSProperties => ({ stroke: c, strokeWidth: w, fill: 'none', strokeLinecap: 'round' });
const OUT = st('var(--ink)', 0.8);

function skin(shape: number, mod: number) {
  const L = 0.9 - shape * 0.062, H = [25, 55, 80, 110, 15][mod] ?? 55;
  return `oklch(${L.toFixed(3)} ${(0.05 + (mod === 4 ? 0 : 0.03)).toFixed(2)} ${H})`;
}
const RACE = (name: string) => ({
  pointed: /Elf|Fae|Pixie|Sylph|Nymph|Dryad|Tiefling|Changeling|Vampire/.test(name),
  horns: /Demon|Tiefling|Oni|Satyr|Faun|Minotaur|Nephilim/.test(name),
  fins: /Merfolk|Triton|Naga|Kappa|Tidekin/.test(name),
  scale: /Dwarf|Halfling|Gnome|Goblin|Pixie|Kappa/.test(name) ? 0.82 : /Giant|Titan|Ogre|Troll|Minotaur|Golem/.test(name) ? 1.12 : 1,
  tint: /Orc|Goblin|Troll|Hobgoblin|Dryad/.test(name) ? 'oklch(0.62 0.09 140)' : /Ghost|Revenant|Vampire/.test(name) ? 'oklch(0.86 0.01 250)' : /Merfolk|Triton|Naga|Tidekin/.test(name) ? 'oklch(0.66 0.07 220)' : /Statue|Golem|Automaton/.test(name) ? 'oklch(0.68 0.01 80)' : /Demon|Oni|Ashborn/.test(name) ? 'oklch(0.55 0.14 30)' : null,
});

export function Figure({ c }: { c: CharacterCard }) {
  if (c.descent?.morphology) return <DescentFigure c={c} />;
  const p = figureFor(c), o = (k: FigureSlot) => FIGURE_OPTIONS[k][p[k]] ?? { shape: 0, mod: 0, name: '' };
  const race = RACE(o('race').name);
  const sk = race.tint ?? skin(o('skin').shape, o('skin').mod);
  const body = o('body'), bw = [0.78, 0.86, 1, 1.06, 1.14, 1.2, 1.28, 1.36, 0.82, 1][body.shape] ?? 1, bh = ([0.8, 0.9, 1, 1.07, 1.14][body.mod] ?? 1) * race.scale;
  const hunched = body.shape === 9;
  const X = (x: number) => 50 + (x - 50) * bw; // horizontal body width
  // ——— face ———
  const fc = o('face'), [tw0 = 12, jw0 = 9, hh0 = 15, ch0 = 3] = ([[12, 9, 15, 3], [13, 12, 13, 6], [13, 13, 14, 9], [11, 8, 17, 4], [13, 6, 15, 1], [10, 9, 15, 1], [9, 12, 15, 6], [10, 7, 16, 2], [15, 13, 13, 7], [10, 13, 15, 7]][fc.shape] ?? [12, 9, 15, 3]);
  const fs = [0.88, 0.94, 1, 1.06, 1.12][fc.mod] ?? 1, wsc = [1, 0.9, 1, 1.1, 1.06][fc.mod] ?? 1;
  const tw = tw0 * fs * wsc, jw = jw0 * fs * wsc, hh = hh0 * fs, chn = ch0 * fs, cx = 50, cy = 28;
  const head = `M${cx - tw} ${cy} C${cx - tw} ${cy - hh * 1.25} ${cx + tw} ${cy - hh * 1.25} ${cx + tw} ${cy} C${cx + jw} ${cy + hh * 0.6} ${cx + chn} ${cy + hh * 0.9} ${cx} ${cy + hh * 0.9} C${cx - chn} ${cy + hh * 0.9} ${cx - jw} ${cy + hh * 0.6} ${cx - tw} ${cy} Z`;
  const top = cy - hh * 0.95, chin = cy + hh * 0.9;
  // ——— pieces ———
  const hair = o('hair'), hc = HAIR[hair.mod] ?? HAIR[0]!;
  const hairBack: ReactNode = [3, 4, 8].includes(hair.shape) ? <path d={hair.shape === 4 ? `M${cx + tw - 2} ${cy} q4 20 0 40 q-3 4 -5 0 q4 -20 1 -40Z` : hair.shape === 8 ? `M${cx + 4} ${top + 4} q12 14 6 36 l-4 0 q4 -20 -6 -32Z` : `M${cx - tw - 2} ${cy - 4} L${cx - tw - 4} ${cy + 34} L${cx + tw + 4} ${cy + 34} L${cx + tw + 2} ${cy - 4}Z`} style={f(hc)} /> : null;
  const hairFront: ReactNode = [
    null,
    <path key="a" d={`M${cx - tw} ${cy - 2} C${cx - tw} ${top - 3} ${cx + tw} ${top - 3} ${cx + tw} ${cy - 2} C${cx + 6} ${top + 4} ${cx - 6} ${top + 4} ${cx - tw} ${cy - 2}Z`} style={f(hc)} />,
    <path key="b" d={`M${cx - tw - 1} ${cy + 2} C${cx - tw - 1} ${top - 4} ${cx + tw + 1} ${top - 4} ${cx + tw + 1} ${cy + 2} L${cx + tw - 2} ${cy - 4} C${cx} ${top + 2} ${cx - 4} ${top + 8} ${cx - tw - 1} ${cy + 2}Z`} style={f(hc)} />,
    <path key="c" d={`M${cx - tw - 2} ${cy + 6} C${cx - tw - 3} ${top - 5} ${cx + tw + 3} ${top - 5} ${cx + tw + 2} ${cy + 6} L${cx + tw - 2} ${cy - 2} Q${cx} ${top + 6} ${cx - tw + 2} ${cy - 2}Z`} style={f(hc)} />,
    <path key="d" d={`M${cx - tw} ${cy} C${cx - tw} ${top - 3} ${cx + tw} ${top - 3} ${cx + tw} ${cy} Q${cx} ${top + 5} ${cx - tw} ${cy}Z`} style={f(hc)} />,
    <g key="e" style={f(hc)}><path d={`M${cx - tw} ${cy - 3} C${cx - tw} ${top - 3} ${cx + tw} ${top - 3} ${cx + tw} ${cy - 3} Q${cx} ${top + 4} ${cx - tw} ${cy - 3}Z`} /><ellipse cx={cx} cy={top - 4} rx={3} ry={4} /></g>,
    <path key="f" d={`M${cx - tw - 3} ${cy} l-3 -8 l5 1 l-1 -9 l6 4 l2 -9 l5 6 l4 -8 l3 8 l6 -5 l-1 9 l6 -1 l-4 8 Q${cx} ${top + 4} ${cx - tw - 3} ${cy}Z`} style={f(hc)} />,
    <g key="g" style={f(hc)}>{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={cx - tw + (i * 2 * tw) / 8} cy={top + 3 + Math.abs(4 - i) * 1.4} r={3.6} />)}</g>,
    <path key="h" d={`M${cx - tw} ${cy - 2} C${cx - tw} ${top - 3} ${cx + tw} ${top - 3} ${cx + tw} ${cy - 2} Q${cx} ${top + 4} ${cx - tw} ${cy - 2}Z`} style={f(hc)} />,
    <g key="i" style={f(hc)}><path d={`M${cx - tw} ${cy - 2} C${cx - tw} ${top - 3} ${cx + tw} ${top - 3} ${cx + tw} ${cy - 2} Q${cx} ${top + 4} ${cx - tw} ${cy - 2}Z`} /><circle cx={cx} cy={top - 3} r={5} /></g>,
  ][hair.shape];
  const ey = cy - 1, ex = Math.max(4.5, tw * 0.45);
  const eyes = o('eyes'), ic = IRIS[eyes.mod] ?? IRIS[0]!;
  const eye = (x: number) => [
    <g key={x}><circle cx={x} cy={ey} r={2.2} style={f('var(--paper)')} /><circle cx={x} cy={ey} r={1.1} style={f(ic)} /></g>,
    <g key={x}><ellipse cx={x} cy={ey} rx={2.6} ry={1.3} style={f('var(--paper)')} /><circle cx={x} cy={ey} r={1} style={f(ic)} /></g>,
    <g key={x}><path d={`M${x - 2.6} ${ey} L${x + 2.6} ${ey - 0.6}`} style={st('var(--ink)', 1.2)} /><circle cx={x} cy={ey} r={0.6} style={f(ic)} /></g>,
    <g key={x}><circle cx={x} cy={ey} r={2.8} style={f('var(--paper)')} /><circle cx={x} cy={ey} r={1.4} style={f(ic)} /></g>,
    <g key={x}><ellipse cx={x} cy={ey + 0.4} rx={2.4} ry={1.2} style={f('var(--paper)')} /><circle cx={x} cy={ey + 0.5} r={0.9} style={f(ic)} /><path d={`M${x - 2.8} ${ey - 0.4} L${x + 2.8} ${ey - 0.4}`} style={st('var(--ink)', 1.4)} /></g>,
    <path key={x} d={`M${x - 2.4} ${ey} Q${x} ${ey + 1.8} ${x + 2.4} ${ey}`} style={st('var(--ink)', 0.9)} />,
    <g key={x}><circle cx={x} cy={ey} r={1.8} style={f('var(--paper)')} /><circle cx={x} cy={ey} r={0.9} style={f(ic)} /><path d={`M${x - 2} ${ey + 2.4} Q${x} ${ey + 3.4} ${x + 2} ${ey + 2.4}`} style={st('var(--indigo)', 0.6)} /></g>,
    <g key={x}><circle cx={x} cy={ey} r={1} style={f(ic)} /><circle cx={x} cy={ey} r={2.8} style={st('var(--ink)', 0.8)} /></g>,
    <g key={x}><circle cx={x} cy={ey} r={1} style={f(ic)} />{x > 50 && <><circle cx={x} cy={ey} r={2.8} style={st('var(--vermilion)', 0.8)} /><path d={`M${x + 2.8} ${ey} q2 8 -1 14`} style={st('var(--vermilion)', 0.4)} /></>}</g>,
    x < 50 ? <g key={x}><ellipse cx={x} cy={ey} rx={3} ry={2.4} style={f('var(--ink)')} /><path d={`M${cx - tw} ${ey - 4} L${cx + tw} ${ey + 2}`} style={st('var(--ink)', 0.6)} /></g> : <g key={x}><circle cx={x} cy={ey} r={2.2} style={f('var(--paper)')} /><circle cx={x} cy={ey} r={1.1} style={f(ic)} /></g>,
  ][eyes.shape];
  const spectaclesBridge = eyes.shape === 7 ? <path d={`M${cx - ex + 2.8} ${ey} L${cx + ex - 2.8} ${ey}`} style={st('var(--ink)', 0.8)} /> : null;
  const nose = o('nose'), nk = [0.7, 1, 1.3, 1.7, 1.7][nose.mod] ?? 1, ny = ey + 1.5, nl = 5 * nk;
  const noseD = [
    `M${cx} ${ny} L${cx + 0.6} ${ny + nl} L${cx - 1.2} ${ny + nl}`,
    `M${cx} ${ny} L${cx + 1.6} ${ny + nl * 1.5} L${cx - 1} ${ny + nl * 1.5}`,
    `M${cx} ${ny} Q${cx + 4 * nk} ${ny + nl * 0.4} ${cx + 1} ${ny + nl} L${cx - 1} ${ny + nl * 0.9}`,
    `M${cx - 1.2} ${ny + nl * 0.6} a1.4 1.2 0 1 0 2.4 0`,
    `M${cx} ${ny} L${cx} ${ny + nl * 0.8} M${cx - 2.6 * nk} ${ny + nl} Q${cx} ${ny + nl + 1.5} ${cx + 2.6 * nk} ${ny + nl}`,
    `M${cx} ${ny} L${cx + 3 * nk} ${ny + nl} L${cx} ${ny + nl}`,
    `M${cx} ${ny} L${cx + 1.4} ${ny + nl * 0.5} L${cx - 0.6} ${ny + nl} L${cx + 0.6} ${ny + nl}`,
    `M${cx - 2.4 * nk} ${ny + nl * 0.8} Q${cx} ${ny + nl * 0.6} ${cx + 2.4 * nk} ${ny + nl * 0.8}`,
    `M${cx} ${ny} L${cx} ${ny + nl * 0.5} M${cx} ${ny + nl * 0.95} m-2.2 0 a2.2 1.8 0 1 0 4.4 0 a2.2 1.8 0 1 0 -4.4 0`,
    `M${cx} ${ny} L${cx + 1} ${ny + nl * 0.8} Q${cx + 2.4} ${ny + nl * 0.5} ${cx + 1.8} ${ny + nl * 0.4}`,
  ][nose.shape] ?? '';
  const noseLen = nose.shape === 1 ? nl * 1.5 : nl;
  const my = Math.min(chin - 2.5, ny + noseLen + 3), mw = ([1.6, 2.2, 2.8, 3.6, 4.2][o('mouth').mod] ?? 2.8);
  const mouthD = [
    `M${cx - mw} ${my} Q${cx} ${my + 2.4} ${cx + mw} ${my}`, `M${cx - mw} ${my + 1} Q${cx} ${my - 1.6} ${cx + mw} ${my + 1}`, `M${cx - mw} ${my} L${cx + mw} ${my}`,
    `M${cx - mw * 0.6} ${my} a${mw * 0.6} 1.6 0 1 0 ${mw * 1.2} 0 a${mw * 0.6} 1.6 0 1 0 ${-mw * 1.2} 0`, `M${cx - mw} ${my + 0.4} Q${cx + mw * 0.3} ${my + 0.8} ${cx + mw} ${my - 1}`,
    `M${cx - mw * 0.6} ${my} Q${cx} ${my - 1.2} ${cx + mw * 0.6} ${my} Q${cx} ${my + 1.6} ${cx - mw * 0.6} ${my}`, `M${cx - mw} ${my - 0.6} Q${cx} ${my + 3.4} ${cx + mw} ${my - 0.6} Z`,
    `M${cx - mw * 0.7} ${my} L${cx + mw * 0.7} ${my}`, `M${cx - mw} ${my} L${cx - mw / 3} ${my - 0.8} L${cx + mw / 3} ${my + 0.8} L${cx + mw} ${my}`, `M${cx} ${my} m-1 0 a1 1.2 0 1 0 2 0 a1 1.2 0 1 0 -2 0`,
  ][o('mouth').shape] ?? '';
  const beard = o('beard'), bc = HAIR[beard.mod] ?? HAIR[0]!;
  const beardEl: ReactNode = [
    null,
    <path key="s" d={`M${cx - jw} ${cy + hh * 0.35} C${cx - jw} ${chin} ${cx + jw} ${chin} ${cx + jw} ${cy + hh * 0.35}`} style={{ ...st(bc, 2.2), opacity: 0.35 }} />,
    <path key="m" d={`M${cx - 3.4} ${my - 0.6} Q${cx} ${my - 3} ${cx + 3.4} ${my - 0.6} Q${cx} ${my - 1.4} ${cx - 3.4} ${my - 0.6}Z`} style={f(bc)} />,
    <path key="lm" d={`M${cx - 7} ${my - 2.4} Q${cx - 4} ${my + 0.4} ${cx} ${my - 1.8} Q${cx + 4} ${my + 0.4} ${cx + 7} ${my - 2.4} Q${cx + 4} ${my - 0.6} ${cx} ${my - 1} Q${cx - 4} ${my - 0.6} ${cx - 7} ${my - 2.4}Z`} style={f(bc)} />,
    <path key="g" d={`M${cx - 2} ${my + 1.4} L${cx + 2} ${my + 1.4} L${cx} ${chin + 4}Z`} style={f(bc)} />,
    <path key="sb" d={`M${cx - jw} ${cy + 2} C${cx - jw} ${chin + 2} ${cx + jw} ${chin + 2} ${cx + jw} ${cy + 2} L${cx + jw - 2} ${cy + 3} Q${cx + 3} ${my} ${cx} ${my + 1.4} Q${cx - 3} ${my} ${cx - jw + 2} ${cy + 3}Z`} style={f(bc)} />,
    <path key="fb" d={`M${cx - tw} ${cy} C${cx - tw} ${chin + 6} ${cx + tw} ${chin + 6} ${cx + tw} ${cy} L${cx + tw - 2} ${cy + 1} Q${cx + 3} ${my - 1} ${cx} ${my + 1.6} Q${cx - 3} ${my - 1} ${cx - tw + 2} ${cy + 1}Z`} style={f(bc)} />,
    <path key="lb" d={`M${cx - tw} ${cy} C${cx - tw} ${chin + 10} ${cx - 2} ${chin + 22} ${cx} ${chin + 24} C${cx + 2} ${chin + 22} ${cx + tw} ${chin + 10} ${cx + tw} ${cy} L${cx + tw - 2} ${cy + 1} Q${cx + 3} ${my - 1} ${cx} ${my + 1.6} Q${cx - 3} ${my - 1} ${cx - tw + 2} ${cy + 1}Z`} style={f(bc)} />,
    <g key="sd" style={f(bc)}><rect x={cx - tw} y={cy - 3} width={2.4} height={9} /><rect x={cx + tw - 2.4} y={cy - 3} width={2.4} height={9} /></g>,
    <path key="fk" d={`M${cx - tw} ${cy} C${cx - tw} ${chin + 4} ${cx - 6} ${chin + 6} ${cx - 3} ${chin + 14} L${cx} ${chin + 6} L${cx + 3} ${chin + 14} C${cx + 6} ${chin + 6} ${cx + tw} ${chin + 4} ${cx + tw} ${cy} Q${cx} ${my + 1} ${cx - tw} ${cy}Z`} style={f(bc)} />,
  ][beard.shape];
  const hw = o('headwear'), hwc = INK[hw.mod] ?? INK[0]!;
  const hatEl: ReactNode = [
    null,
    <g key="1"><path d={`M${cx - tw} ${top + 4} Q${cx} ${top - 14} ${cx + tw} ${top + 4}Z`} style={f(hwc)} /><rect x={cx - tw - 4} y={top + 2} width={tw * 2 + 8} height={3.4} style={f('var(--ink)')} /><circle cx={cx} cy={top - 3} r={2} style={f('var(--vermilion)')} /></g>,
    <path key="2" d={`M${cx - tw - 6} ${top + 4} L${cx} ${top - 10} L${cx + tw + 6} ${top + 4} Q${cx} ${top - 1} ${cx - tw - 6} ${top + 4}Z`} style={{ ...f(hwc), ...OUT }} />,
    <path key="3" d={`M${cx - tw - 3} ${chin + 4} C${cx - tw - 5} ${top - 8} ${cx + tw + 5} ${top - 8} ${cx + tw + 3} ${chin + 4} L${cx + tw - 1} ${chin} C${cx + tw} ${top + 2} ${cx - tw} ${top + 2} ${cx - tw + 1} ${chin}Z`} style={f(hwc)} />,
    <path key="4" d={`M${cx - tw + 1} ${top + 4} L${cx - tw} ${top - 8} L${cx - tw / 2} ${top - 2} L${cx} ${top - 11} L${cx + tw / 2} ${top - 2} L${cx + tw} ${top - 8} L${cx + tw - 1} ${top + 4}Z`} style={{ ...f(hwc === INK[0] ? 'var(--vermilion)' : hwc), ...OUT }} />,
    <path key="5" d={`M${cx - tw - 12} ${top + 6} L${cx} ${top - 8} L${cx + tw + 12} ${top + 6}Z`} style={{ ...f(hwc), ...OUT }} />,
    <path key="6" d={`M${cx - tw - 1} ${top + 6} C${cx - tw - 3} ${top - 12} ${cx + tw + 3} ${top - 12} ${cx + tw + 1} ${top + 6} Q${cx} ${top + 1} ${cx - tw - 1} ${top + 6}Z`} style={{ ...f(hwc), ...OUT }} />,
    <g key="7" style={f(hwc)}><path d={`M${cx - tw} ${top + 5} C${cx - tw} ${top - 7} ${cx + tw} ${top - 7} ${cx + tw} ${top + 5}Z`} /><path d={`M${cx} ${top + 3} L${cx + tw + 7} ${top + 5} L${cx + tw} ${top + 1}Z`} /></g>,
    <g key="8"><path d={`M${cx - tw - 1} ${cy} C${cx - tw - 1} ${top - 8} ${cx + tw + 1} ${top - 8} ${cx + tw + 1} ${cy}Z`} style={{ ...f(hwc), ...OUT }} /><rect x={cx - 1} y={top - 2} width={2} height={cy - top + 6} style={f('var(--ink)')} /></g>,
    <path key="9" d={`M${cx - tw - 2} ${top + 2} C${cx - tw - 2} ${top - 6} ${cx + tw + 2} ${top - 6} ${cx + tw + 2} ${top + 2} L${cx + tw + 6} ${chin + 18} L${cx - tw - 6} ${chin + 18}Z`} style={{ ...f(hwc), opacity: 0.55 }} />,
  ][hw.shape];
  // ——— body & clothes ———
  const T = o('top'), tc = INK[T.mod] ?? INK[0]!, B = o('bottom'), btc = INK[B.mod] ?? INK[1]!, S = o('shoes'), sc = INK[S.mod] ?? INK[0]!;
  const neckY = chin - 1, sh = neckY + 8, waist = 108, hip = 114, knee = 150, ankle = 184;
  const torso = `M${X(32)} ${sh} Q${X(50)} ${sh - 4} ${X(68)} ${sh} L${X(65)} ${waist} L${X(35)} ${waist}Z`;
  const armL = `M${X(33)} ${sh + 2} L${X(25)} ${waist + 4}`, armR = `M${X(67)} ${sh + 2} L${X(75)} ${waist + 4}`;
  const longTop = [1, 2, 4].includes(T.shape), skirt = [2, 3, 8].includes(B.shape) || [2, 4].includes(T.shape);
  const legs = <g style={f(sk)}><rect x={X(38)} y={waist} width={9 * bw} height={ankle - waist} /><rect x={X(53)} y={waist} width={9 * bw} height={ankle - waist} /></g>;
  const bottomEl: ReactNode = (() => {
    const L = X(37), R = X(63), m = 50;
    switch (B.shape) {
      case 0: return <path d={`M${L} ${waist} L${R} ${waist} L${R} ${ankle - 2} L${m + 1.5} ${ankle - 2} L${m} ${hip + 6} L${m - 1.5} ${ankle - 2} L${L} ${ankle - 2}Z`} style={f(btc)} />;
      case 1: return <path d={`M${L} ${waist} L${R} ${waist} L${R} ${knee + 6} L${m + 1.5} ${knee + 6} L${m} ${hip + 6} L${m - 1.5} ${knee + 6} L${L} ${knee + 6}Z`} style={f(btc)} />;
      case 2: return <path d={`M${L} ${waist} L${R} ${waist} L${X(70)} ${ankle} L${X(30)} ${ankle}Z`} style={f(btc)} />;
      case 3: return <path d={`M${L} ${waist} L${R} ${waist} L${X(68)} ${knee - 4} L${X(32)} ${knee - 4}Z`} style={f(btc)} />;
      case 4: return <path d={`M${L} ${waist} L${R} ${waist} L${X(68)} ${ankle - 4} L${m + 2} ${ankle - 4} L${m} ${hip + 10} L${m - 2} ${ankle - 4} L${X(32)} ${ankle - 4}Z`} style={{ ...f(btc), ...OUT }} />;
      case 5: return <path d={`M${L} ${waist} L${R} ${waist} L${X(65)} ${knee} L${X(35)} ${knee}Z`} style={{ ...f(btc), ...OUT, strokeDasharray: '2 2' }} />;
      case 6: return <g style={f(btc)}><rect x={X(38)} y={waist} width={9 * bw} height={ankle - waist - 2} /><rect x={X(53)} y={waist} width={9 * bw} height={ankle - waist - 2} /><rect x={L} y={waist} width={R - L} height={10} /></g>;
      case 7: return <path d={`M${L} ${waist} L${R} ${waist} L${R} ${knee + 14} L${R - 3} ${knee + 10} L${m + 2} ${knee + 16} L${m} ${hip + 6} L${m - 2} ${knee + 12} L${L + 3} ${knee + 16} L${L} ${knee + 10}Z`} style={f(btc)} />;
      case 8: return <path d={`M${L} ${waist} L${R} ${waist} L${X(66)} ${ankle - 2} L${X(34)} ${ankle - 2}Z`} style={f(tc)} />;
      default: return <path d={`M${L} ${waist} L${R} ${waist} L${R} ${hip + 16} L${m + 1} ${hip + 16} L${m} ${hip + 6} L${m - 1} ${hip + 16} L${L} ${hip + 16}Z`} style={f(btc)} />;
    }
  })();
  const topEl: ReactNode = (() => {
    const base = <path d={torso} style={f(tc)} />;
    switch (T.shape) {
      case 0: return <g>{base}<g style={f('var(--vermilion)')}>{[0, 1, 2, 3].map(i => <g key={i}><circle cx={47} cy={sh + 8 + i * 9} r={1.3} /><circle cx={53} cy={sh + 8 + i * 9} r={1.3} /></g>)}<rect x={X(30)} y={sh - 2} width={8} height={3} /><rect x={X(70) - 8} y={sh - 2} width={8} height={3} /></g><path d={`M${X(35)} ${waist} L${X(33)} ${hip + 14} L${X(67)} ${hip + 14} L${X(65)} ${waist}`} style={f(tc)} /></g>;
      case 1: return <path d={`M${X(32)} ${sh - 2} Q50 ${sh - 6} ${X(68)} ${sh - 2} L${X(80)} ${knee + 10} L${X(20)} ${knee + 10}Z`} style={{ ...f(tc), ...OUT }} />;
      case 2: return <g><path d={`M${X(32)} ${sh} Q50 ${sh - 4} ${X(68)} ${sh} L${X(70)} ${ankle} L${X(30)} ${ankle}Z`} style={{ ...f(tc), ...OUT }} /><rect x={X(35)} y={waist - 4} width={X(65) - X(35)} height={3} style={f('var(--vermilion)')} /></g>;
      case 3: return <g>{base}<path d={`M${X(36)} ${sh + 12} L${X(64)} ${sh + 12} M${X(36)} ${sh + 24} L${X(64)} ${sh + 24} M${X(36)} ${sh + 36} L${X(64)} ${sh + 36}`} style={st('var(--paper)', 0.8)} /><circle cx={X(31)} cy={sh + 1} r={5} style={f(tc)} /><circle cx={X(69)} cy={sh + 1} r={5} style={f(tc)} /></g>;
      case 4: return <path d={`M${X(36)} ${sh} Q50 ${sh + 6} ${X(64)} ${sh} L${X(62)} ${waist} L${X(74)} ${ankle} L${X(26)} ${ankle} L${X(38)} ${waist}Z`} style={{ ...f(tc), ...OUT }} />;
      case 5: return <path d={`M${X(32)} ${sh} L${X(68)} ${sh} L${X(66)} ${hip + 4} L${X(60)} ${hip - 2} L${X(54)} ${hip + 6} L${X(46)} ${hip - 2} L${X(40)} ${hip + 5} L${X(34)} ${hip - 1}Z`} style={{ ...f(tc), ...OUT }} />;
      case 6: return <g>{base}<path d={`M${X(35)} ${waist} L${X(33)} ${hip + 8} L${X(67)} ${hip + 8} L${X(65)} ${waist}`} style={f(tc)} /><rect x={X(35)} y={waist - 3} width={X(65) - X(35)} height={3} style={f('var(--ink)')} /></g>;
      case 7: return <g><path d={`M${X(32)} ${sh} Q50 ${sh - 4} ${X(68)} ${sh} L${X(66)} ${hip + 22} L${X(34)} ${hip + 22}Z`} style={{ ...f(tc), ...OUT }} /><path d={`M44 ${sh - 1} L56 ${sh + 26}`} style={st('var(--paper)', 1.2)} /><rect x={X(34)} y={waist - 6} width={X(66) - X(34)} height={6} style={f('var(--vermilion)')} /></g>;
      case 8: return <g><path d={torso} style={f('var(--paper)')} /><path d={`M${X(34)} ${sh + 2} L46 ${sh + 2} L50 ${waist} L${X(35)} ${waist}Z M${X(66)} ${sh + 2} L54 ${sh + 2} L50 ${waist} L${X(65)} ${waist}Z`} style={f(tc)} /></g>;
      default: return <g><path d={torso} style={f('var(--paper-deep)')} /><path d={`M42 ${sh + 6} L58 ${sh + 6} L${X(62)} ${knee} L${X(38)} ${knee}Z`} style={{ ...f(tc), ...OUT }} /></g>;
    }
  })();
  const sleeve = T.shape === 8 || T.shape === 5 ? sk : tc;
  const shoeEl: ReactNode = (() => {
    const l = X(38), r = X(53), w = 9 * bw;
    const pair = (y: number, h: number, ext: number, style: CSSProperties) => <g style={style}><rect x={l - ext} y={y} width={w + ext} height={h} rx={1.4} /><rect x={r} y={y} width={w + ext} height={h} rx={1.4} /></g>;
    switch (S.shape) {
      case 0: return pair(ankle - 8, 12, 2, f(sc));
      case 1: return pair(knee + 4, ankle + 4 - knee - 4, 2, f(sc));
      case 2: return <g>{pair(ankle + 2, 2, 2, f(sc))}<path d={`M${l} ${ankle - 2} L${l + w} ${ankle + 2} M${r} ${ankle + 2} L${r + w} ${ankle - 2}`} style={st(sc, 0.8)} /></g>;
      case 3: return pair(ankle, 4, 2, f(sk));
      case 4: return pair(ankle - 1, 5, 2, { ...f(sc), ...OUT });
      case 5: return <g>{pair(ankle, 3, 1, f(sk))}{pair(ankle + 3, 1.6, 2, f(sc))}{pair(ankle + 4.6, 1.4, 0, f('var(--ink)'))}</g>;
      case 6: return pair(ankle - 2, 6, 3, f(sc));
      case 7: return pair(ankle - 10, 14, 1, { ...f(sc), ...OUT, strokeDasharray: '1 1' });
      case 8: return <g>{pair(ankle - 12, 16, 2, { ...f(sc), ...OUT })}</g>;
      default: return <g>{pair(ankle - 2, 6, 3, f(sc))}<rect x={l + 2} y={ankle - 1} width={3} height={2} style={f('var(--vermilion)')} /><rect x={r + 4} y={ankle - 1} width={3} height={2} style={f('var(--vermilion)')} /></g>;
    }
  })();
  const it = o('item'), itc = INK[it.mod] ?? INK[0]!, hx = X(77), hy = waist + 6;
  const itemEl: ReactNode = [
    null,
    <g key="1"><path d={`M${hx} ${hy - 50} L${hx} ${hy + 4}`} style={st('var(--ink)', 2.2)} /><path d={`M${hx - 5} ${hy - 2} L${hx + 5} ${hy - 2}`} style={st(itc === INK[0] ? 'var(--vermilion)' : itc, 2.4)} /></g>,
    <g key="2"><path d={`M${hx} ${hy} L${hx} ${hy + 8}`} style={st('var(--ink)', 0.8)} /><rect x={hx - 5} y={hy + 8} width={10} height={14} rx={2} style={{ ...f(itc === INK[0] ? 'var(--vermilion)' : itc), ...OUT }} /></g>,
    <rect key="3" x={hx - 7} y={hy - 2} width={13} height={16} style={{ ...f(itc), ...OUT }} />,
    <g key="4"><path d={`M${hx - 2} ${hy + 2} L${hx + 14} ${hy - 12}`} style={st(itc === INK[4] ? 'var(--ink)' : itc, 3.4)} /><circle cx={hx + 14} cy={hy - 12} r={2.2} style={f('var(--vermilion)')} /></g>,
    <path key="5" d={`M${hx + 1} ${hy - 70} L${hx + 1} ${ankle + 6} M${hx - 3} ${hy - 67} Q${hx + 1} ${hy - 76} ${hx + 5} ${hy - 67}`} style={st(itc === INK[4] ? 'var(--ink)' : itc, 2)} />,
    <g key="6"><path d={`M${hx} ${hy} L${hx} ${hy - 22}`} style={st('var(--indigo)', 1)} /><circle cx={hx} cy={hy - 25} r={4} style={f(itc === INK[0] ? 'var(--vermilion)' : itc)} /></g>,
    <g key="7"><path d={`M${hx} ${hy} L${hx + 18} ${hy - 70}`} style={st(itc === INK[4] ? 'var(--ink)' : itc, 1.4)} /><path d={`M${hx + 18} ${hy - 70} Q${hx + 26} ${hy - 30} ${hx + 22} ${hy}`} style={st('var(--ink)', 0.4)} /></g>,
    <g key="8"><path d={`M${hx} ${hy + 6} L${hx} ${hy - 50}`} style={st('var(--ink)', 1)} /><path d={`M${hx - 18} ${hy - 44} Q${hx} ${hy - 62} ${hx + 18} ${hy - 44}Z`} style={{ ...f(itc), ...OUT }} /></g>,
    <g key="9"><ellipse cx={hx + 2} cy={hy - 4} rx={6} ry={8} style={{ ...f(itc === INK[0] ? 'var(--paper)' : itc), ...OUT }} /><path d={`M${hx - 1} ${hy - 6} l2 0 M${hx + 3} ${hy - 6} l2 0`} style={st('var(--ink)', 1)} /></g>,
  ][it.shape];
  const ears = race.pointed
    ? <g style={f(sk)}><path d={`M${cx - tw + 1} ${cy - 2} L${cx - tw - 7} ${cy - 10} L${cx - tw + 1} ${cy + 4}Z`} /><path d={`M${cx + tw - 1} ${cy - 2} L${cx + tw + 7} ${cy - 10} L${cx + tw - 1} ${cy + 4}Z`} /></g>
    : race.fins ? <g style={f('var(--indigo)')}><path d={`M${cx - tw + 1} ${cy - 4} L${cx - tw - 6} ${cy} L${cx - tw + 1} ${cy + 5}Z`} /><path d={`M${cx + tw - 1} ${cy - 4} L${cx + tw + 6} ${cy} L${cx + tw - 1} ${cy + 5}Z`} /></g>
      : <g style={f(sk)}><ellipse cx={cx - tw} cy={cy + 1} rx={2} ry={3.4} /><ellipse cx={cx + tw} cy={cy + 1} rx={2} ry={3.4} /></g>;
  const horns = race.horns ? <g style={f('var(--paper-deep)')}><path d={`M${cx - 6} ${top + 3} Q${cx - 14} ${top - 6} ${cx - 10} ${top - 14} Q${cx - 9} ${top - 4} ${cx - 2} ${top + 2}Z`} style={{ ...f('var(--paper-deep)'), ...OUT }} /><path d={`M${cx + 6} ${top + 3} Q${cx + 14} ${top - 6} ${cx + 10} ${top - 14} Q${cx + 9} ${top - 4} ${cx + 2} ${top + 2}Z`} style={{ ...f('var(--paper-deep)'), ...OUT }} /></g> : null;
  const drip = nose.mod === 4 ? <path d={`M${cx + 0.4} ${ny + noseLen + 1} q-1.4 2.4 0 3.4 q1.4 -1 0 -3.4Z`} style={f('var(--indigo)')} /> : null;
  const tilt = hunched ? 'rotate(8 50 120)' : undefined;
  return (
    <svg viewBox="-10 -30 120 240" className="w-full bg-paper-deep" role="img" aria-label={`Figure: ${FIGURE_SLOTS.map(k => o(k).name).join(', ')}`}>
      <ellipse cx={50} cy={ankle + 9} rx={30} ry={3} style={{ ...f('var(--ink)'), opacity: 0.18 }} />
      <g transform={`translate(0 ${(ankle + 8) * (1 - bh)}) scale(1 ${bh})`}>
        {legs}{!skirt || longTop ? null : null}{bottomEl}{shoeEl}
        <g transform={tilt}>
          {hairBack}
          <path d={armL} style={st(sleeve, 7 * Math.min(1.3, bw))} /><path d={armR} style={st(sleeve, 7 * Math.min(1.3, bw))} />
          <circle cx={X(25)} cy={waist + 6} r={3} style={f(sk)} /><circle cx={X(75)} cy={waist + 6} r={3} style={f(sk)} />
          {topEl}
          <rect x={cx - 4} y={neckY - 2} width={8} height={10} style={f(sk)} />
          {ears}<path d={head} style={{ ...f(sk), ...OUT }} />{horns}
          {eye(cx - ex)}{eye(cx + ex)}{spectaclesBridge}
          <path d={noseD} style={st('var(--ink)', 0.9)} />{drip}
          <path d={mouthD} style={{ ...st('var(--vermilion)', 1), fill: o('mouth').shape === 6 ? 'var(--paper)' : 'none' }} />
          {beardEl}{hairFront}{hatEl}{itemEl}
        </g>
      </g>
    </svg>
  );
}

export function Portrait({ c, s, setS }: { c: CharacterCard; s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const p = figureFor(c);
  const change = (k: FigureSlot, i: number) => setS(setFigure(s, c.id, k, i));
  return (
    <div className="grid gap-3 sm:grid-cols-[200px_minmax(0,1fr)]">
      <figure className="w-48"><Figure c={c} /></figure>
      <details className="min-w-0">
        <summary className="label cursor-pointer">Dress the figure ({FIGURE_SLOTS.length} features · {FIGURE_OPTIONS.race.length}+ options each)</summary>
        <div className="mt-2 grid gap-1">
          {FIGURE_SLOTS.map(k => (
            <div key={k} className="flex items-center gap-1 text-sm">
              <span className="label w-24 shrink-0">{SLOT_LABEL[k]}</span>
              <button type="button" className="border border-ink px-2" aria-label={`Previous ${SLOT_LABEL[k]}`} onClick={() => change(k, p[k] - 1)}>‹</button>
              <select aria-label={SLOT_LABEL[k]} className="field min-w-0 flex-1 py-0" value={p[k]} onChange={e => change(k, Number(e.target.value))}>
                {FIGURE_OPTIONS[k].map((opt, i) => <option key={i} value={i}>{opt.name}</option>)}
              </select>
              <button type="button" className="border border-ink px-2" aria-label={`Next ${SLOT_LABEL[k]}`} onClick={() => change(k, p[k] + 1)}>›</button>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
