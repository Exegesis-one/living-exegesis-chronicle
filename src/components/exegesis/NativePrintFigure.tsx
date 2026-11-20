import { useEffect, useState } from 'react';
import type { Plate } from '@/lib/portrait-view';
import { paintPersonPrint, personPrintInks } from '@/lib/person-print';

/** SVG scene adapter, rasterized only when its inherited plate changes. */
export function NativePrintFigure({ plate, x, y, size }: { plate: Plate | null | undefined; x: number; y: number; size: number }) {
  const [image, setImage] = useState('');
  useEffect(() => {
    if (!plate) { setImage(''); return; }
    const canvas = document.createElement('canvas'); canvas.width = 140; canvas.height = 180;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    paintPersonPrint(ctx, 140, 180, plate, .2, personPrintInks());
    setImage(canvas.toDataURL());
  }, [plate]);
  return image ? <image href={image} x={x - size * .65} y={y - size * 1.7} width={size * 1.3} height={size * 1.8} /> : null;
}