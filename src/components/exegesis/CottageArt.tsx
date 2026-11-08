/* Toca-style procedural cottage art. Rounded chunky shapes, bold outlines, token colours only. */

const v = (n: string) => `var(--${n})`;
const L = v('toca-line');
const SW = 3;

function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const choose = <T,>(arr: T[], h: number, salt: number) => arr[((h >>> (salt * 4)) >>> 0) % arr.length]!;

export function Inside() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* back wall with plaster blobs */}
      <rect width="800" height="400" fill={v('toca-wall')} />
      <rect y="0" width="800" height="40" fill={v('toca-wood-dark')} />
      {[80, 260, 440, 720].map(x => <rect key={x} x={x} y="0" width="22" height="330" fill={v('toca-wood')} stroke={L} strokeWidth={SW} />)}
      {[[180, 120], [370, 90], [500, 170], [760, 200]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="26" ry="14" fill={v('toca-wall-shade')} />)}
      {/* window */}
      <rect x="320" y="90" width="110" height="90" rx="14" fill={v('toca-sky')} stroke={L} strokeWidth={SW + 1} />
      <path d="M330 170 Q360 140 380 160 Q400 135 420 165 L420 172 L330 172Z" fill={v('toca-grass')} />
      <line x1="375" y1="90" x2="375" y2="180" stroke={L} strokeWidth={SW} />
      <rect x="312" y="178" width="126" height="12" rx="6" fill={v('toca-wood')} stroke={L} strokeWidth={SW} />
      {/* floor planks */}
      <rect y="320" width="800" height="80" fill={v('toca-floor')} stroke={L} strokeWidth={SW} />
      {[0, 1, 2].map(i => <line key={i} x1="0" x2="800" y1={340 + i * 20} y2={340 + i * 20} stroke={v('toca-floor-dark')} strokeWidth="3" />)}
      {/* rug */}
      <ellipse cx="420" cy="360" rx="130" ry="24" fill={v('toca-teal')} stroke={L} strokeWidth={SW} />
      <ellipse cx="420" cy="360" rx="96" ry="14" fill="none" stroke={v('toca-mustard')} strokeWidth="5" strokeDasharray="10 8" />
      {/* hearth */}
      <path d="M30 330 L30 200 Q30 180 50 180 L210 180 Q230 180 230 200 L230 330Z" fill={v('toca-iron')} stroke={L} strokeWidth={SW + 1} />
      {[[45, 195], [100, 195], [155, 195], [70, 225], [130, 225], [185, 225]].map(([x, y], i) => <rect key={i} x={x} y={y} width="44" height="22" rx="6" fill={v('toca-wall-shade')} stroke={L} strokeWidth="2" />)}
      <path d="M65 330 Q65 260 130 260 Q195 260 195 330Z" fill={v('toca-line')} />
      <path d="M95 325 Q100 290 115 300 Q125 270 140 300 Q155 285 160 325Z" fill={v('toca-fire')} stroke={L} strokeWidth="2" />
      {/* peat bricks */}
      <rect x="92" y="318" width="76" height="12" rx="4" fill={v('toca-wood-dark')} />
      {/* pot */}
      <path d="M95 275 Q95 315 130 315 Q165 315 165 275Z" fill={v('toca-line')} stroke={L} strokeWidth={SW} />
      <ellipse cx="130" cy="275" rx="36" ry="9" fill={v('toca-mud')} stroke={L} strokeWidth={SW} />
      <path d="M118 262 q-8 -18 4 -32 M140 262 q10 -18 -2 -34" stroke={v('toca-white')} strokeWidth="4" fill="none" opacity=".7" />
      {/* bench */}
      <rect x="250" y="276" width="200" height="22" rx="10" fill={v('toca-wood')} stroke={L} strokeWidth={SW} />
      <rect x="268" y="296" width="16" height="34" rx="5" fill={v('toca-wood-dark')} stroke={L} strokeWidth={SW} />
      <rect x="416" y="296" width="16" height="34" rx="5" fill={v('toca-wood-dark')} stroke={L} strokeWidth={SW} />
      <circle cx="430" cy="268" r="9" fill={v('toca-mustard')} stroke={L} strokeWidth="2" />
      {/* slate pebbles for child */}
      {[[470, 372], [488, 368], [478, 358], [500, 375]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="9" ry="6" fill={v('toca-iron')} stroke={L} strokeWidth="2" />)}
      {/* door */}
      <rect x="560" y="95" width="140" height="235" rx="18" fill={v('toca-wood')} stroke={L} strokeWidth={SW + 1} />
      {[590, 630, 670].map(x => <line key={x} x1={x} y1="110" x2={x} y2="320" stroke={v('toca-wood-dark')} strokeWidth="4" />)}
      <circle cx="685" cy="215" r="7" fill={v('toca-mustard')} stroke={L} strokeWidth="2" />
      {/* lintel + five pegs (fourth replaced: paler wood) */}
      <rect x="550" y="78" width="160" height="20" rx="8" fill={v('toca-wood-dark')} stroke={L} strokeWidth={SW} />
      {[0, 1, 2, 3, 4].map(i => (
        <g key={i}>
          <rect x={572 + i * 28} y={56} width="12" height="26" rx="5" fill={i === 3 ? v('toca-mustard') : v('toca-wood')} stroke={L} strokeWidth="2.5" />
          {[0, 1].map(k => <line key={k} x1={573 + i * 28} x2={583 + i * 28} y1={64 + k * 7} y2={64 + k * 7} stroke={L} strokeWidth="1.5" />)}
        </g>
      ))}
      {/* dorken: long ash shaft, two grips, broad blade, brass wire repair */}
      <g>
        <rect x="629" y="150" width="12" height="160" rx="6" fill={v('toca-mustard')} stroke={L} strokeWidth={SW} />
        <rect x="614" y="160" width="42" height="12" rx="6" fill={v('toca-wood')} stroke={L} strokeWidth={SW} />
        <rect x="616" y="214" width="38" height="11" rx="5" fill={v('toca-wood')} stroke={L} strokeWidth={SW} />
        <path d="M612 296 Q610 330 635 336 Q660 330 658 296 Q635 288 612 296Z" fill={v('toca-iron')} stroke={L} strokeWidth={SW} />
        <path d="M618 318 Q635 326 652 318" stroke={v('toca-mud')} strokeWidth="6" fill="none" />
        {[0, 1, 2, 3].map(k => <line key={k} x1="626" x2="644" y1={238 + k * 5} y2={236 + k * 5} stroke={v('toca-fire')} strokeWidth="3" />)}
      </g>
    </g>
  );
}

export function Yard({ phase }: { phase: number }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <rect width="800" height="400" fill={v('toca-sky')} />
      {[[120, 50], [520, 35], [700, 70]].map(([x, y], i) => (
        <g key={i} fill={v('toca-white')} stroke={L} strokeWidth="2.5">
          <ellipse cx={x} cy={y} rx="40" ry="16" /><ellipse cx={x! + 28} cy={y! - 8} rx="24" ry="14" />
        </g>
      ))}
      {/* levee bank */}
      <path d="M150 165 Q400 55 800 75 L800 130 Q450 115 150 175Z" fill={v('toca-grass')} stroke={L} strokeWidth={SW + 1} />
      <path d="M160 170 Q450 120 800 130 L800 150 Q450 140 160 182Z" fill={v('toca-moss')} stroke={L} strokeWidth={SW} />
      {/* workers on crest */}
      {[300, 380, 460].map((x, i) => (
        <g key={x} transform={`translate(${x} ${80 - i * 4})`}>
          <rect x="-7" y="-4" width="14" height="22" rx="6" fill={[v('toca-plum'), v('toca-teal'), v('toca-mustard')][i]} stroke={L} strokeWidth="2" />
          <circle cy="-12" r="8" fill={v('toca-skin-2')} stroke={L} strokeWidth="2" />
          <line x1="8" y1="0" x2="16" y2="24" stroke={L} strokeWidth="3" />
        </g>
      ))}
      {/* ditch water */}
      <path d="M0 200 Q300 150 800 150 L800 185 Q350 190 0 240Z" fill={v('toca-water')} stroke={L} strokeWidth={SW} />
      {[120, 330, 560].map(x => <path key={x} d={`M${x} ${205 - x / 20} q14 -6 28 0 q14 6 28 0`} stroke={v('toca-white')} strokeWidth="3" fill="none" />)}
      {/* muddy ground */}
      <path d="M0 240 Q350 190 800 185 L800 400 L0 400Z" fill={v('toca-mud')} stroke={L} strokeWidth={SW} />
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={40 + i * 66} cy={300 + (i % 3) * 28} rx="18" ry="6" fill={v('toca-floor-dark')} opacity=".6" />)}
      {[[260, 240], [700, 230], [600, 360]].map(([x, y], i) => (
        <g key={i} fill={v('toca-grass')} stroke={L} strokeWidth="2">
          <path d={`M${x} ${y} q-4 -18 -10 -22 M${x} ${y} q2 -22 4 -28 M${x} ${y} q6 -16 14 -20`} fill="none" stroke={v('toca-moss')} strokeWidth="4" />
        </g>
      ))}
      {/* oak post with five cuts */}
      <rect x="156" y="168" width="30" height="155" rx="8" fill={v('toca-wood')} stroke={L} strokeWidth={SW + 1} />
      <path d="M156 178 Q171 160 186 178" fill={v('toca-wood-dark')} stroke={L} strokeWidth={SW} />
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M158 ${192 + i * 14} l26 -4`} stroke={L} strokeWidth="3.5" />)}
      <rect x="156" y="262" width="30" height="61" rx="6" fill={v('toca-mud')} stroke={L} strokeWidth={SW} />
      {/* doorway back */}
      <path d="M20 360 L20 300 Q60 270 100 300 L100 360Z" fill={v('toca-wood')} stroke={L} strokeWidth={SW + 1} />
      <circle cx="88" cy="330" r="5" fill={v('toca-mustard')} stroke={L} strokeWidth="2" />
      {phase >= 2 && <Figure x={phase >= 3 ? 215 : 620} y={phase >= 3 ? 270 : 230} small who="boy" />}
    </g>
  );
}

import { composeDoll, LIVES, type Doll, type Layer } from '@/lib/paper-doll';
export { type Doll };

/** Back-compat: a figure is the paper doll composed from that person's life. */
export function Figure({ x, y, small, who }: { x: number; y: number; small?: boolean; who: string; seed?: string }) {
  const life = LIVES[who];
  if (!life) return null;
  return <PaperDoll x={x} y={y} doll={composeDoll(life)} scale={small && life.age >= 14 ? 0.62 : 1} />;
}

const has = (d: Doll, kind: string) => d.layers.find(l => l.kind === kind);
const slot = (d: Doll, s: Layer['slot']) => d.layers.filter(l => l.slot === s);

/** Layered paper doll: body, then legs, feet, tunic, overgarments, belt, marks, head, props. */
export function PaperDoll({ x, y, doll: d, scale = 1, sit = false, lifted = false }: { x: number; y: number; doll: Doll; scale?: number; sit?: boolean; lifted?: boolean }) {
  const s = d.build === 'child' ? scale * 0.62 : scale;
  const skin = v(d.skin);
  const lean = d.build === 'stooped' ? 8 : 0;
  const wide = d.build === 'broad' ? 4 : d.build === 'slight' ? -3 : 0;
  const legs = slot(d, 'legs')[0];
  const feet = slot(d, 'feet')[0];
  const top = slot(d, 'top')[0];
  const mood = d.mood;
  const legY = sit ? 40 : 48;
  return (
    <g transform={`translate(${x} ${y + (lifted ? -14 : 0)}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cy={sit ? 70 : 92} rx="34" ry="7" fill={L} opacity={lifted ? '.1' : '.2'} />
      {/* legs */}
      {sit ? <>
        <rect x="-20" y={legY} width="40" height="14" rx="6" fill={v(legs?.ink ?? 'indigo')} stroke={L} strokeWidth={SW} />
        <rect x="14" y={legY + 4} width="14" height="30" rx="6" fill={v(legs?.ink ?? 'indigo')} stroke={L} strokeWidth={SW} />
        <rect x="-6" y={legY + 4} width="14" height="30" rx="6" fill={v(legs?.ink ?? 'indigo')} stroke={L} strokeWidth={SW} />
      </> : <>
        <rect x={-18 - wide / 2} y={legY} width="14" height="38" rx="6" fill={v(legs?.ink ?? 'indigo')} stroke={L} strokeWidth={SW} />
        <rect x={4 + wide / 2} y={legY} width="14" height="38" rx="6" fill={v(legs?.ink ?? 'indigo')} stroke={L} strokeWidth={SW} />
      </>}
      {/* feet */}
      {feet?.kind === 'tall-boots' && !sit && [-12, 12].map(cx => <path key={cx} d={`M${cx - 9} 66 L${cx + 9} 66 L${cx + 10} 86 Q${cx + 14} 92 ${cx} 93 L${cx - 10} 93Z`} fill={v('toca-line')} stroke={L} strokeWidth="2" />)}
      {feet?.kind === 'shoes' && [-12, 12].map(cx => <ellipse key={cx} cx={sit ? cx + 8 : cx} cy={sit ? 80 : 88} rx="12" ry="7" fill={v('toca-wood-dark')} stroke={L} strokeWidth="2" />)}
      {feet?.kind === 'bare' && [-12, 12].map(cx => <ellipse key={cx} cx={sit ? cx + 8 : cx} cy={sit ? 80 : 88} rx="10" ry="6" fill={skin} stroke={L} strokeWidth="2" />)}
      {feet?.kind === 'tall-boots' && sit && [2, 22].map(cx => <rect key={cx} x={cx - 9} y={legY + 18} width="18" height="20" rx="5" fill={v('toca-line')} />)}
      <g transform={`rotate(${lean} 0 50)`}>
        {/* torso */}
        <path d={`M${-28 - wide} 52 Q${-32 - wide} 6 0 2 Q${32 + wide} 6 ${28 + wide} 52 Q0 60 ${-28 - wide} 52Z`} fill={v(top?.ink ?? 'toca-teal')} stroke={L} strokeWidth={SW} />
        {has(d, 'silt-hem') && <path d={`M${-28 - wide} 46 Q0 54 ${28 + wide} 46 L${28 + wide} 52 Q0 60 ${-28 - wide} 52Z`} fill={v('toca-mud')} opacity=".9" />}
        {has(d, 'apron') && <path d="M-16 22 L16 22 L20 56 Q0 60 -20 56Z" fill={v('toca-white')} stroke={L} strokeWidth="2.5" />}
        {has(d, 'shoulder-pad') && <ellipse cx={20 + wide} cy="10" rx="12" ry="7" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" />}
        {slot(d, 'belt').map(b => b.kind === 'reed-sash'
          ? <g key="b"><rect x={-28 - wide} y="40" width={56 + wide * 2} height="8" rx="3" fill={v(b.ink)} stroke={L} strokeWidth="2" />{[-18, -8, 2, 12].map(k => <line key={k} x1={k} x2={k + 6} y1="40" y2="48" stroke={L} strokeWidth="1.2" />)}</g>
          : <rect key="b" x={-28 - wide} y="42" width={56 + wide * 2} height="7" rx="3" fill={v(b.ink)} stroke={L} strokeWidth="2" />)}
        {/* arms */}
        <path d="M-26 14 Q-40 32 -34 50" stroke={v(top?.ink ?? 'toca-teal')} strokeWidth="13" fill="none" />
        <path d={has(d, 'rod') ? 'M26 14 Q40 20 40 6' : 'M26 14 Q40 32 34 50'} stroke={v(top?.ink ?? 'toca-teal')} strokeWidth="13" fill="none" />
        <circle cx="-35" cy="52" r="7" fill={skin} stroke={L} strokeWidth="2.5" />
        <circle cx={has(d, 'rod') ? 40 : 34} cy={has(d, 'rod') ? 4 : 52} r="7" fill={skin} stroke={L} strokeWidth="2.5" />
        {/* props */}
        {has(d, 'rod') && <><rect x="38" y="-50" width="7" height="140" rx="3" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" />{[0, 1].map(i => <line key={i} x1="37" x2="46" y1={60 + i * 12} y2={60 + i * 12} stroke={v('vermilion')} strokeWidth="3" />)}</>}
        {has(d, 'tablet') && <rect x="-46" y="26" width="18" height="24" rx="3" fill={v('toca-iron')} stroke={L} strokeWidth="2.5" />}
        {has(d, 'pin') && <rect x="30" y="20" width="6" height="34" rx="2" fill={v('toca-iron')} stroke={L} strokeWidth="2" transform="rotate(-30 33 37)" />}
        {has(d, 'satchel') && <><path d="M-24 6 L22 46" stroke={v('toca-wood-dark')} strokeWidth="4" /><rect x="14" y="38" width="24" height="20" rx="5" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" /><rect x="14" y="38" width="24" height="7" rx="3" fill={v('toca-wood-dark')} /></>}
        {/* head */}
        <g transform={d.build === 'stooped' ? 'translate(4 4)' : undefined}>
          <rect x="-7" y="-6" width="14" height="12" fill={skin} stroke={L} strokeWidth="2.5" />
          {d.hair === 'curls' && [-28, -18, 18, 28].map(cx => <circle key={cx} cx={cx} cy="-40" r="11" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" />)}
          {d.hair === 'braids' && <><rect x="-36" y="-40" width="10" height="38" rx="5" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" /><rect x="26" y="-40" width="10" height="38" rx="5" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" /></>}
          <ellipse cy="-38" rx="31" ry="30" fill={skin} stroke={L} strokeWidth={SW} />
          <circle cx="-31" cy="-36" r="6" fill={skin} stroke={L} strokeWidth="2.5" />
          <circle cx="31" cy="-36" r="6" fill={skin} stroke={L} strokeWidth="2.5" />
          {d.hair === 'bun' && <><path d="M-30 -44 Q-28 -72 0 -70 Q28 -72 30 -44 Q0 -58 -30 -44Z" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" /><circle cy="-74" r="11" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" /></>}
          {d.hair === 'crop' && <path d="M-31 -40 Q-30 -72 0 -70 Q30 -72 31 -40 Q20 -54 0 -52 Q-18 -56 -31 -40Z" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" />}
          {(d.hair === 'curls' || d.hair === 'braids') && <path d="M-31 -42 Q-26 -74 0 -70 Q26 -74 31 -42 Q14 -60 0 -54 Q-14 -60 -31 -42Z" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" />}
          {d.hair === 'tuft' && <path d="M-26 -52 Q-10 -80 0 -62 Q8 -84 18 -60 Q28 -66 26 -50 Q0 -60 -26 -52Z" fill={v(d.hairInk)} stroke={L} strokeWidth="2.5" />}
          {slot(d, 'head').map(hd => hd.kind === 'brim'
            ? <g key="h"><ellipse cy="-62" rx="44" ry="8" fill={v(hd.ink)} /><path d="M-24 -62 Q-22 -92 0 -92 Q22 -92 24 -62Z" fill={v(hd.ink)} /><rect x="-24" y="-70" width="48" height="6" fill={v('vermilion')} /></g>
            : hd.kind === 'shawl' ? <path key="h" d="M-38 -30 Q-40 -80 0 -78 Q40 -80 38 -30 Q30 -56 0 -60 Q-30 -56 -38 -30Z" fill={v(hd.ink)} stroke={L} strokeWidth="2.5" />
            : <path key="h" d="M-36 -28 Q-40 -82 0 -80 Q40 -82 36 -28 Q32 -60 0 -62 Q-32 -60 -36 -28Z" fill={v(hd.ink)} stroke={L} strokeWidth="2.5" />)}
          <ellipse cx="-17" cy="-28" rx="7" ry="4" fill={v('toca-cheek')} opacity=".7" />
          <ellipse cx="17" cy="-28" rx="7" ry="4" fill={v('toca-cheek')} opacity=".7" />
          <ellipse cx="-11" cy="-38" rx="6" ry="7" fill={v('toca-white')} stroke={L} strokeWidth="2" />
          <ellipse cx="11" cy="-38" rx="6" ry="7" fill={v('toca-white')} stroke={L} strokeWidth="2" />
          <circle cx={mood === 'cheeky' || mood === 'curious' ? -9 : -11} cy="-37" r="3.4" fill={L} />
          <circle cx={mood === 'cheeky' || mood === 'curious' ? 13 : 11} cy="-37" r="3.4" fill={L} />
          {mood === 'worried' && <><path d="M-18 -50 L-5 -47 M18 -50 L5 -47" stroke={L} strokeWidth="2.5" /><path d="M-6 -16 Q0 -21 6 -16" stroke={L} strokeWidth="2.5" fill="none" /></>}
          {mood === 'strained' && <><path d="M-17 -48 L-5 -50 M17 -48 L5 -50 M-7 -18 L7 -18" stroke={L} strokeWidth="2.5" /></>}
          {(mood === 'cheeky' || mood === 'curious') && <path d="M-8 -20 Q0 -10 9 -20" stroke={L} strokeWidth="2.5" fill={v('toca-cheek')} />}
          {mood === 'curious' && <path d="M-17 -52 Q-11 -56 -5 -52 M5 -50 Q11 -54 17 -50" stroke={L} strokeWidth="2.5" fill="none" />}
          {mood === 'stern' && <><path d="M-18 -48 L-4 -45 M18 -48 L4 -45" stroke={L} strokeWidth="3.5" /><path d="M-6 -17 L6 -17" stroke={L} strokeWidth="3" /></>}
          {mood === 'puffed' && <ellipse cy="-16" rx="5" ry="6" fill={L} />}
          <path d="M-2 -30 Q2 -26 3 -30" stroke={L} strokeWidth="2" fill="none" />
          {d.build === 'stooped' && <path d="M-20 -24 q4 2 6 0 M14 -24 q4 2 6 0" stroke={L} strokeWidth="1.5" fill="none" opacity=".5" />}
        </g>
      </g>
    </g>
  );
}
