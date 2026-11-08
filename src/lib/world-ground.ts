/**
 * Ground for any compiled room: walkable spots and refusals come from the room's own fixtures and
 * the settlement's terrain. Grid cells from `compileRoom` map to stage coordinates; nothing is saved.
 */
import type { CompiledRoom } from './room-projection';
import { ROOM_W, ROOM_H } from './room-projection';
import type { Ground, Spot } from './cottage-ground';

export const STAGE_W = 800, STAGE_H = 420;
export const cellX = (x: number) => 50 + x * (700 / (ROOM_W - 1));
export const cellFeet = (y: number) => 200 + y * 30;

export function groundOf(room: CompiledRoom): Ground {
  const taken = new Set([...room.props.map(p => `${p.x},${p.y}`), ...room.occupants.map(o => `${o.x},${o.y}`)]);
  const floorWord = { turf: 'packed turf', plank: 'floor planks', flag: 'flagstones', sand: 'sanded floor' }[room.floor];
  const spots: Spot[] = [];
  for (let y = 1; y < ROOM_H - 1; y++) for (let x = 0; x < ROOM_W; x++) {
    if (taken.has(`${x},${y}`) || (x + y) % 2) continue;
    spots.push({ id: `f${x}-${y}`, x: cellX(x), y: cellFeet(y) - 90, pose: 'stand', support: floorWord });
  }
  const bench = room.props.find(p => p.fixture === 'bench');
  if (bench) spots.push({ id: 'bench', x: cellX(bench.x), y: cellFeet(bench.y) - 80, pose: 'sit', support: 'the long bench' });
  const bed = room.props.find(p => p.fixture === 'bed');
  if (bed) spots.push({ id: 'bed', x: cellX(bed.x), y: cellFeet(bed.y) - 70, pose: 'sit', support: 'the edge of the pallet' });
  const door = room.props.find(p => p.fixture === 'door');
  if (door) spots.push({ id: 'door', x: cellX(door.x), y: STAGE_H - 100, pose: 'stand', support: 'the doorway', exit: 'yard' });
  const hearth = room.props.find(p => p.fixture === 'hearth');
  const fuel = /marsh|fen/.test(room.terrain) ? 'cut sods' : /forest|river/.test(room.terrain) ? 'split wood' : /mountain|hill/.test(room.terrain) ? 'coal and wood' : 'dried dung and brush';
  const refusals = [
    { x: 0, y: 0, w: STAGE_W, h: 110, why: 'Roof beams; nothing up there will hold a person.' },
    ...(hearth ? [{ x: cellX(hearth.x) - 60, y: 110, w: 120, h: 110, why: `The hearth is lit; ${fuel} smoulder in it.` }] : []),
  ];
  return { spots, refusals };
}
