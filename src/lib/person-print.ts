import type { Plate } from './portrait-view';
import { paintPlate } from './portrait-view';

export interface PrintInks { ink: string; paper: string; indigo: string; vermilion: string }

/** A printing process, not a costume: anatomy is painted first, then pigment
 * is separated into bounded washes and a carbon key block. No mesh facets are
 * outlined. Grain and registration are fixed to the sheet, never to a person. */
export function paintPersonPrint(ctx: CanvasRenderingContext2D, W: number, H: number, plate: Plate, turn: number, inks: PrintInks) {
  const sheet = document.createElement('canvas');
  sheet.width = Math.max(1, Math.round(W * 1.5)); sheet.height = Math.max(1, Math.round(H * 1.5));
  const brush = sheet.getContext('2d'); if (!brush) return;
  paintPlate(brush, sheet.width, sheet.height, plate, turn, inks.ink, true);
  const colour = (css: string) => {
    brush.fillStyle = css; brush.fillRect(0, 0, 1, 1);
    return Array.from(brush.getImageData(0, 0, 1, 1).data).slice(0, 3);
  };
  const image = brush.getImageData(0, 0, sheet.width, sheet.height), source = new Uint8ClampedArray(image.data);
  const carbon = colour(inks.ink), paper = colour(inks.paper), blue = colour(inks.indigo), red = colour(inks.vermilion);
  const lum = (i: number) => ((source[i] ?? 0) * .3 + (source[i + 1] ?? 0) * .59 + (source[i + 2] ?? 0) * .11) / 255;
  for (let y = 1; y < sheet.height - 1; y++) for (let x = 1; x < sheet.width - 1; x++) {
    const i = (y * sheet.width + x) * 4, a = source[i + 3] ?? 0;
    const neighbours = [i - 4, i + 4, i - sheet.width * 4, i + sheet.width * 4];
    if (a < 45) {
      // Very slight capillary spread beyond the key block, never a glow.
      const wet = neighbours.find(j => (source[j + 3] ?? 0) > 160);
      if (wet !== undefined) { for (let c = 0; c < 3; c++) image.data[i + c] = carbon[c] ?? 0; image.data[i + 3] = 30; }
      continue;
    }
    const l = lum(i), r = source[i] ?? 0, b = source[i + 2] ?? 0;
    const edge = a > 150 && neighbours.some(j => (source[j + 3] ?? 0) < 65 || ((source[j + 3] ?? 0) > 150 && Math.abs(l - lum(j)) > .24));
    const pigment = l < .18 ? carbon : r > b * 1.18 ? red : blue;
    const density = l < .25 ? .83 : l < .47 ? .58 : l < .69 ? .32 : .12;
    const fibre = ((x * 13 + y * 7 + (x * y) % 19) % 29) / 29;
    for (let c = 0; c < 3; c++) {
      const wash = (paper[c] ?? 0) * (1 - density) + (pigment[c] ?? 0) * density;
      // Warm and cool blocks overlap through the same four-ink palette.
      const overlap = ((paper[c] ?? 0) * .75 + (red[c] ?? 0) * .25) * .14;
      image.data[i + c] = edge ? carbon[c] ?? 0 : wash * (.83 + fibre * .04) + overlap;
    }
    image.data[i + 3] = edge ? 220 : Math.round(a * (.87 + fibre * .09));
  }
  brush.putImageData(image, 0, 0);
  ctx.clearRect(0, 0, W, H); ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  // A dilute, slightly misregistered impression feathers into the paper;
  // the decisive key block is still legible over the wet impression.
  ctx.globalAlpha = .16; ctx.filter = 'blur(0.65px)';
  ctx.drawImage(sheet, .55, .3, W, H);
  ctx.filter = 'none'; ctx.globalAlpha = .92;
  ctx.drawImage(sheet, 0, 0, W, H); ctx.restore();
}

export function personPrintInks(): PrintInks {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return { ink: token('--ink'), paper: token('--paper'), indigo: token('--indigo'), vermilion: token('--vermilion') };
}