/* Toca-style procedural cottage art. Rounded chunky shapes, bold outlines, token colours only. */

const v = (n: string) => `var(--${n})`;
const L = v('toca-line');
const SW = 3;

function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function pick<T>(arr: T[], h: number, salt: number): T { return arr[((h >>> (salt * 3)) ^ (h * (salt + 1))) >>> 0 % arr.length] ?? arr[(h >>> salt) % arr.length]!; }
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

type Who = 'elder' | 'daughter' | 'child' | 'reeve' | 'boy';
const MOOD: Record<Who, 'worried' | 'strained' | 'cheeky' | 'stern' | 'puffed'> = {
  elder: 'worried', daughter: 'strained', child: 'cheeky', reeve: 'stern', boy: 'puffed',
};

/** Procedural Toca-style figure. Features and clothing are composed from a seed. */
export function Figure({ x, y, small, who, seed = '' }: { x: number; y: number; small?: boolean; who: Who | string; seed?: string }) {
  const h = hash(who + seed);
  const s = small ? 0.62 : 1;
  const skin = choose(['toca-skin-1', 'toca-skin-2', 'toca-skin-3'], h, 1);
  const top = choose(['toca-teal', 'toca-plum', 'toca-mustard', 'toca-moss', 'vermilion', 'indigo'], h, 2);
  const trousers = choose(['toca-wood-dark', 'indigo', 'toca-iron', 'toca-plum'], h, 3);
  const hairCol = who === 'elder' ? 'toca-white' : choose(['toca-wood-dark', 'toca-line', 'toca-fire', 'toca-mustard'], h, 4);
  const hair = choose(['bun', 'crop', 'curls', 'braids', 'tuft'], h, 5);
  const garment = choose(['apron', 'vest', 'sash', 'collar'], h, 6);
  const hat = who === 'reeve' ? 'brim' : who === 'elder' ? 'shawl' : choose(['none', 'none', 'cap', 'band'], h, 7);
  const mood = MOOD[who as Who] ?? 'cheeky';
  const pattern = (h >>> 9) % 3;

  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round" className="transition-transform hover:-translate-y-1">
      <ellipse cy="92" rx="34" ry="7" fill={L} opacity=".2" />
      {/* legs + boots */}
      <rect x="-18" y="48" width="14" height="38" rx="6" fill={v(trousers)} stroke={L} strokeWidth={SW} />
      <rect x="4" y="48" width="14" height="38" rx="6" fill={v(trousers)} stroke={L} strokeWidth={SW} />
      <ellipse cx="-12" cy="88" rx="12" ry="7" fill={v('toca-line')} />
      <ellipse cx="12" cy="88" rx="12" ry="7" fill={v('toca-line')} />
      {/* body */}
      <path d="M-28 52 Q-32 6 0 2 Q32 6 28 52 Q0 60 -28 52Z" fill={v(top)} stroke={L} strokeWidth={SW} />
      {pattern === 1 && [0, 1, 2].map(i => <line key={i} x1="-26" x2="26" y1={18 + i * 12} y2={18 + i * 12} stroke={v('toca-white')} strokeWidth="3" opacity=".55" />)}
      {pattern === 2 && [[-12, 20], [10, 30], [-6, 42], [14, 14]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="3" fill={v('toca-white')} opacity=".7" />)}
      {garment === 'apron' && <path d="M-16 22 L16 22 L20 54 Q0 58 -20 54Z" fill={v('toca-white')} stroke={L} strokeWidth="2.5" />}
      {garment === 'vest' && <><path d="M-26 14 L-8 6 L-10 54 L-27 50Z" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" /><path d="M26 14 L8 6 L10 54 L27 50Z" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" /></>}
      {garment === 'sash' && <path d="M-24 10 L24 40 L22 48 L-26 18Z" fill={v('toca-mustard')} stroke={L} strokeWidth="2.5" />}
      {garment === 'collar' && <path d="M-16 6 Q0 22 16 6 Q0 14 -16 6Z" fill={v('toca-white')} stroke={L} strokeWidth="2.5" />}
      <rect x="-28" y="44" width="56" height="7" rx="3" fill={v('toca-wood-dark')} stroke={L} strokeWidth="2" />
      {/* arms */}
      <path d={mood === 'strained' ? 'M-26 14 Q-44 30 -36 48' : 'M-26 14 Q-40 32 -34 50'} stroke={v(top)} strokeWidth="13" fill="none" />
      <path d={mood === 'strained' ? 'M-26 14 Q-44 30 -36 48' : 'M-26 14 Q-40 32 -34 50'} stroke={L} strokeWidth="2" fill="none" opacity=".0" />
      <path d={who === 'reeve' ? 'M26 14 Q40 20 40 6' : 'M26 14 Q40 32 34 50'} stroke={v(top)} strokeWidth="13" fill="none" />
      <circle cx="-35" cy={mood === 'strained' ? 50 : 52} r="7" fill={v(skin)} stroke={L} strokeWidth="2.5" />
      <circle cx={who === 'reeve' ? 40 : 34} cy={who === 'reeve' ? 4 : 52} r="7" fill={v(skin)} stroke={L} strokeWidth="2.5" />
      {mood === 'strained' && <path d="M-42 44 l-6 -4 M-40 54 l-7 2" stroke={v('vermilion')} strokeWidth="2.5" />}
      {/* props */}
      {who === 'reeve' && <><rect x="38" y="-50" width="7" height="140" rx="3" fill={v('toca-wood')} stroke={L} strokeWidth="2.5" />{[0, 1].map(i => <line key={i} x1="37" x2="46" y1={60 + i * 12} y2={60 + i * 12} stroke={v('vermilion')} strokeWidth="3" />)}<rect x="-40" y="26" width="18" height="24" rx="3" fill={v('toca-iron')} stroke={L} strokeWidth="2.5" /></>}
      {who === 'boy' && <rect x="30" y="20" width="6" height="34" rx="2" fill={v('toca-iron')} stroke={L} strokeWidth="2" transform="rotate(-30 33 37)" />}
      {/* neck + head */}
      <rect x="-7" y="-6" width="14" height="12" fill={v(skin)} stroke={L} strokeWidth="2.5" />
      {hair === 'curls' && [-28, -18, 18, 28].map(cx => <circle key={cx} cx={cx} cy="-40" r="11" fill={v(hairCol)} stroke={L} strokeWidth="2.5" />)}
      {hair === 'braids' && <><rect x="-36" y="-40" width="10" height="38" rx="5" fill={v(hairCol)} stroke={L} strokeWidth="2.5" /><rect x="26" y="-40" width="10" height="38" rx="5" fill={v(hairCol)} stroke={L} strokeWidth="2.5" /></>}
      <ellipse cy="-38" rx="31" ry="30" fill={v(skin)} stroke={L} strokeWidth={SW} />
      {/* ears */}
      <circle cx="-31" cy="-36" r="6" fill={v(skin)} stroke={L} strokeWidth="2.5" />
      <circle cx="31" cy="-36" r="6" fill={v(skin)} stroke={L} strokeWidth="2.5" />
      {/* hair top */}
      {hair === 'bun' && <><path d="M-30 -44 Q-28 -72 0 -70 Q28 -72 30 -44 Q0 -58 -30 -44Z" fill={v(hairCol)} stroke={L} strokeWidth="2.5" /><circle cy="-74" r="11" fill={v(hairCol)} stroke={L} strokeWidth="2.5" /></>}
      {hair === 'crop' && <path d="M-31 -40 Q-30 -72 0 -70 Q30 -72 31 -40 Q20 -54 0 -52 Q-18 -56 -31 -40Z" fill={v(hairCol)} stroke={L} strokeWidth="2.5" />}
      {(hair === 'curls' || hair === 'braids') && <path d="M-31 -42 Q-26 -74 0 -70 Q26 -74 31 -42 Q14 -60 0 -54 Q-14 -60 -31 -42Z" fill={v(hairCol)} stroke={L} strokeWidth="2.5" />}
      {hair === 'tuft' && <path d="M-26 -52 Q-10 -80 0 -62 Q8 -84 18 -60 Q28 -66 26 -50 Q0 -60 -26 -52Z" fill={v(hairCol)} stroke={L} strokeWidth="2.5" />}
      {/* hats */}
      {hat === 'brim' && <><ellipse cy="-62" rx="44" ry="8" fill={v('toca-line')} /><path d="M-24 -62 Q-22 -92 0 -92 Q22 -92 24 -62Z" fill={v('toca-line')} /><rect x="-24" y="-70" width="48" height="6" fill={v('vermilion')} /></>}
      {hat === 'shawl' && <path d="M-38 -30 Q-40 -80 0 -78 Q40 -80 38 -30 Q30 -56 0 -60 Q-30 -56 -38 -30Z" fill={v('indigo')} stroke={L} strokeWidth="2.5" />}
      {hat === 'cap' && <><path d="M-28 -52 Q-26 -76 0 -76 Q26 -76 28 -52Z" fill={v('toca-teal')} stroke={L} strokeWidth="2.5" /><circle cy="-78" r="5" fill={v('toca-mustard')} stroke={L} strokeWidth="2" /></>}
      {hat === 'band' && <rect x="-30" y="-58" width="60" height="7" rx="3" fill={v('toca-mustard')} stroke={L} strokeWidth="2" />}
      {/* face */}
      <ellipse cx="-17" cy="-28" rx="7" ry="4" fill={v('toca-cheek')} opacity=".7" />
      <ellipse cx="17" cy="-28" rx="7" ry="4" fill={v('toca-cheek')} opacity=".7" />
      <ellipse cx="-11" cy="-38" rx="6" ry="7" fill={v('toca-white')} stroke={L} strokeWidth="2" />
      <ellipse cx="11" cy="-38" rx="6" ry="7" fill={v('toca-white')} stroke={L} strokeWidth="2" />
      <circle cx={mood === 'cheeky' ? -9 : -11} cy={mood === 'worried' ? -36 : -37} r="3.4" fill={L} />
      <circle cx={mood === 'cheeky' ? 13 : 11} cy={mood === 'worried' ? -36 : -37} r="3.4" fill={L} />
      {mood === 'worried' && <><path d="M-18 -50 L-5 -47" stroke={L} strokeWidth="2.5" /><path d="M18 -50 L5 -47" stroke={L} strokeWidth="2.5" /><path d="M-6 -16 Q0 -21 6 -16" stroke={L} strokeWidth="2.5" fill="none" />{[-14, -4, 6].map(x => <path key={x} d={`M${x} -62 q4 3 8 0`} stroke={L} strokeWidth="1.5" fill="none" opacity=".5" />)}</>}
      {mood === 'strained' && <><path d="M-17 -48 L-5 -50" stroke={L} strokeWidth="2.5" /><path d="M17 -48 L5 -50" stroke={L} strokeWidth="2.5" /><path d="M-7 -18 L7 -18" stroke={L} strokeWidth="2.5" /><path d="M24 -50 q4 6 0 9 q-4 -3 0 -9" fill={v('toca-sky')} stroke={L} strokeWidth="1.5" /></>}
      {mood === 'cheeky' && <><path d="M-17 -50 Q-11 -54 -5 -50" stroke={L} strokeWidth="2.5" fill="none" /><path d="M5 -52 Q11 -56 17 -52" stroke={L} strokeWidth="2.5" fill="none" /><path d="M-8 -20 Q0 -10 9 -20" stroke={L} strokeWidth="2.5" fill={v('toca-cheek')} /></>}
      {mood === 'stern' && <><path d="M-18 -48 L-4 -45" stroke={L} strokeWidth="3.5" /><path d="M18 -48 L4 -45" stroke={L} strokeWidth="3.5" /><path d="M-6 -17 L6 -17" stroke={L} strokeWidth="3" /><path d="M-10 -24 Q0 -20 10 -24" stroke={v('toca-wood-dark')} strokeWidth="5" fill="none" /></>}
      {mood === 'puffed' && <><ellipse cy="-16" rx="5" ry="6" fill={L} /><path d="M-30 -56 q-6 4 -4 10 M32 -54 q6 4 4 10" stroke={v('toca-sky')} strokeWidth="3" fill="none" /></>}
      <path d="M-2 -30 Q2 -26 3 -30" stroke={L} strokeWidth="2" fill="none" />
      {who === 'elder' && <path d="M-20 -24 q4 2 6 0 M14 -24 q4 2 6 0" stroke={L} strokeWidth="1.5" fill="none" opacity=".5" />}
    </g>
  );
}
void pick;
