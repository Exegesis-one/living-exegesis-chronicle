import type { WoodblockPlate } from '@/lib/person-woodblock';
import { PersonWoodblock } from './PersonWoodblock';

/** The same actual cuts as the portrait, scaled directly into the settlement. */
export function NativePrintFigure({ plate, x, y, size }: { plate: WoodblockPlate | null | undefined; x: number; y: number; size: number }) {
  return plate ? <g transform={`translate(${x-size*.65} ${y-size*1.7}) scale(${size*1.3/plate.width})`}><PersonWoodblock plate={plate} /></g> : null;
}