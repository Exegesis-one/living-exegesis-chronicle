/**
 * Where a body can be put, derived from the physical substrate of each scene:
 * surfaces that bear weight become spots; fire, water and slick bank are refusals with reasons.
 */
export type Pose = 'stand' | 'sit';
export type Spot = { id: string; x: number; y: number; pose: Pose; support: string; exit?: 'inside' | 'yard' };
export type Refusal = { x: number; y: number; w: number; h: number; why: string };
export type Ground = { spots: Spot[]; refusals: Refusal[] };

/** Figure origin sits ~90 units above the feet. */
const feet = (x: number, groundY: number, id: string, support: string): Spot => ({ id, x, y: groundY - 90, pose: 'stand', support });

export const GROUND: Record<'inside' | 'yard', Ground> = {
  inside: {
    spots: [
      ...[260, 340, 420, 500].map((x, i) => feet(x, 350 + (i % 2) * 14, `floor-${i}`, 'floor planks over packed earth')),
      { id: 'bench', x: 350, y: 205, pose: 'sit', support: 'ash bench, waist high' },
      feet(630, 350, 'threshold', 'stone threshold'),
      { ...feet(730, 352, 'out', 'the doorway'), exit: 'yard' },
    ],
    refusals: [
      { x: 30, y: 180, w: 200, h: 150, why: 'The hearth is lit; peat embers under the pot.' },
      { x: 300, y: 80, w: 150, h: 120, why: 'The window is too small to climb.' },
      { x: 0, y: 0, w: 800, h: 70, why: 'Roof beams; nothing up there will hold a person.' },
    ],
  },
  yard: {
    spots: [
      ...[240, 330, 430, 540, 660].map((x, i) => feet(x, 320 + (i % 3) * 18, `mud-${i}`, 'trodden mud, firm enough')),
      feet(215, 330, 'post', 'firm footing by the oak post'),
      { ...feet(60, 360, 'door', 'back through the door'), exit: 'inside' },
    ],
    refusals: [
      { x: 0, y: 150, w: 800, h: 70, why: 'The ditch water is over knee depth and the bottom is soft silt.' },
      { x: 150, y: 50, w: 650, h: 100, why: 'The bank is across the ditch; no plank crosses it here.' },
    ],
  },
};

export function resolveDrop(g: Ground, x: number, y: number, reach = 90): { spot: Spot } | { refused: string } {
  const r = g.refusals.find(f => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
  let best: Spot | null = null, bd = Infinity;
  for (const s of g.spots) { const d = Math.hypot(s.x - x, s.y + 60 - y); if (d < bd) { bd = d; best = s; } }
  if (r && (!best || bd > 40)) return { refused: r.why };
  if (!best || bd > reach) return { refused: 'Nothing there will bear weight.' };
  return { spot: best };
}
