import type { ReactNode } from 'react';
import { STICKERS, STICKER_SLOTS, cycleSticker, portraitFor, type AmnesiacState, type CharacterCard, type StickerSlot } from '@/lib/amnesiac';

// Sticker bank: flat four-ink shapes pasted onto a bust silhouette (viewBox 0 0 100 120).
const ART: Record<StickerSlot, ReactNode[]> = {
  hair: [
    <g key="h0"><path d="M24 30 Q50 6 76 30 L80 34 L20 34 Z" className="fill-indigo" /><rect x="18" y="32" width="64" height="4" className="fill-ink" /><circle cx="50" cy="22" r="3" className="fill-vermilion" /></g>,
    <path key="h1" d="M22 58 Q20 14 50 12 Q80 14 78 58 L70 58 Q70 24 50 24 Q30 24 30 58 Z" className="fill-indigo" />,
    <path key="h2" d="M28 36 Q30 14 50 14 Q70 14 72 36 L76 78 L66 76 L66 36 Q50 26 34 36 L34 76 L24 78 Z" className="fill-ink" />,
    <path key="h3" d="M30 28 L34 12 L42 22 L50 8 L58 22 L66 12 L70 28 Z" className="fill-vermilion" />,
    <path key="h4" d="M28 36 L22 22 L34 26 L36 12 L46 22 L52 8 L58 22 L68 12 L66 26 L78 22 L72 36 Q50 22 28 36 Z" className="fill-ink" />,
    <path key="h5" d="M32 34 Q50 26 68 34" className="fill-none stroke-ink" strokeWidth="2" />,
  ],
  eyes: [
    <g key="e0" className="fill-paper stroke-ink" strokeWidth="1.2"><circle cx="42" cy="44" r="4" /><circle cx="58" cy="44" r="4" /><circle cx="42" cy="44" r="1.6" className="fill-ink" /><circle cx="58" cy="44" r="1.6" className="fill-ink" /></g>,
    <g key="e1" className="stroke-paper" strokeWidth="2" strokeLinecap="round"><path d="M37 44 L46 42" /><path d="M54 42 L63 44" /></g>,
    <g key="e2" className="fill-none stroke-paper" strokeWidth="1.5"><path d="M37 44 Q42 47 47 44" /><path d="M53 44 Q58 47 63 44" /></g>,
    <g key="e3"><circle cx="58" cy="44" r="2" className="fill-paper" /><ellipse cx="42" cy="44" rx="6" ry="5" className="fill-ink" /><path d="M30 38 L72 50" className="stroke-ink" strokeWidth="1.2" /></g>,
    <g key="e4" className="fill-none stroke-vermilion" strokeWidth="1.5"><circle cx="42" cy="44" r="5" /><circle cx="58" cy="44" r="5" /><path d="M47 44 L53 44" /><circle cx="42" cy="44" r="1.4" className="fill-paper" /><circle cx="58" cy="44" r="1.4" className="fill-paper" /></g>,
  ],
  face: [
    <path key="f0" d="M40 58 Q45 54 50 57 Q55 54 60 58 Q55 57 50 60 Q45 57 40 58 Z" className="fill-ink" />,
    <path key="f1" d="M36 54 Q50 82 64 54 Q60 70 50 72 Q40 70 36 54 Z" className="fill-ink" />,
    <path key="f2" d="M60 36 L66 54" className="stroke-vermilion" strokeWidth="2" />,
    <path key="f3" d="M43 60 Q50 65 57 60" className="fill-none stroke-paper" strokeWidth="1.5" />,
    <path key="f4" d="M43 63 Q50 58 57 63" className="fill-none stroke-paper" strokeWidth="1.5" />,
  ],
  clothing: [
    <g key="c0"><path d="M18 120 L22 88 Q50 76 78 88 L82 120 Z" className="fill-indigo" /><g className="fill-vermilion"><circle cx="46" cy="96" r="1.6" /><circle cx="54" cy="96" r="1.6" /><circle cx="46" cy="106" r="1.6" /><circle cx="54" cy="106" r="1.6" /></g><rect x="20" y="86" width="12" height="3" className="fill-vermilion" /><rect x="68" y="86" width="12" height="3" className="fill-vermilion" /></g>,
    <path key="c1" d="M14 120 L26 82 L50 92 L74 82 L86 120 Z" className="fill-ink" />,
    <g key="c2"><path d="M18 120 L24 86 Q50 78 76 86 L82 120 Z" className="fill-paper-deep stroke-ink" /><path d="M50 82 L50 120" className="stroke-vermilion" strokeWidth="3" /></g>,
    <g key="c3"><path d="M18 120 L22 86 Q50 76 78 86 L82 120 Z" className="fill-ink" /><path d="M30 96 L70 96 M30 106 L70 106" className="stroke-paper" strokeWidth="1" /></g>,
    <path key="c4" d="M22 120 Q30 92 36 84 Q50 92 64 84 Q70 92 78 120 Z" className="fill-vermilion" />,
    <path key="c5" d="M20 120 L24 88 L34 92 L40 84 L50 92 L60 84 L66 92 L76 88 L80 120 L70 114 L60 120 L50 114 L40 120 L30 114 Z" className="fill-paper-deep stroke-ink" />,
  ],
  item: [
    <g key="i0"><path d="M84 60 L84 112" className="stroke-ink" strokeWidth="2.5" /><path d="M78 100 L90 100" className="stroke-vermilion" strokeWidth="3" /></g>,
    <g key="i1"><rect x="80" y="92" width="10" height="14" className="fill-vermilion stroke-ink" /><path d="M85 86 L85 92" className="stroke-ink" /></g>,
    <rect key="i2" x="76" y="96" width="16" height="12" className="fill-indigo stroke-ink" />,
    <g key="i3"><path d="M74 102 L94 92" className="stroke-ink" strokeWidth="4" /><circle cx="94" cy="92" r="2.5" className="fill-vermilion" /></g>,
    <path key="i4" d="M88 56 L88 120 M84 58 Q88 50 92 58" className="fill-none stroke-ink" strokeWidth="2" />,
    <g key="i5"><path d="M84 120 L84 92" className="stroke-indigo" strokeWidth="1.5" /><circle cx="84" cy="88" r="4" className="fill-vermilion" /></g>,
  ],
};

export function Portrait({ c, s, setS }: { c: CharacterCard; s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const p = portraitFor(c);
  const label = STICKER_SLOTS.map(k => STICKERS[k][p[k]]?.name).join(', ');
  return (
    <figure className="w-32 shrink-0">
      <svg viewBox="0 0 100 120" className="w-full bg-paper-deep" role="img" aria-label={`Portrait: ${label}`}>
        {/* silhouette */}
        <path d="M14 120 Q16 88 38 82 L40 72 Q30 64 30 46 Q30 22 50 22 Q70 22 70 46 Q70 64 60 72 L62 82 Q84 88 86 120 Z" className="fill-ink opacity-80" />
        {ART.clothing[p.clothing]}{ART.face[p.face]}{ART.eyes[p.eyes]}{ART.hair[p.hair]}{ART.item[p.item]}
      </svg>
      <div className="mt-1 flex flex-wrap gap-1">
        {STICKER_SLOTS.map(k => <button key={k} type="button" className="label underline" title={`Change ${k}`} onClick={() => setS(cycleSticker(s, c.id, k))}>{k}</button>)}
      </div>
    </figure>
  );
}
