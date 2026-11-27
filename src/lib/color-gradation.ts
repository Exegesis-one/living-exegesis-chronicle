/** Shared pigment ramps: several restrained tonal shifts instead of one flat
 * fill or a single light/dark pair. Inputs always come from world materials or
 * semantic palette tokens; these helpers only grade their existing colour. */
export const PIGMENT_STOPS = [0, .16, .38, .62, .84, 1] as const;

export function pigmentTone(color: readonly number[], t: number, strength = 1): number[] {
  const u = Math.max(0, Math.min(1, t));
  const light = 1 + strength * (.18 - .38 * u + .045 * Math.sin(Math.PI * u));
  return color.map(v => Math.max(0, Math.min(255, Math.round(v * light))));
}

export function pigmentCss(color: readonly number[], t: number, strength = 1): string {
  return `rgb(${pigmentTone(color, t, strength).join(' ')})`;
}

export function addPigmentStops(gradient: CanvasGradient, color: readonly number[], strength = 1): void {
  for (const t of PIGMENT_STOPS) gradient.addColorStop(t, pigmentCss(color, t, strength));
}

/** CSS-token equivalent for architecture and props whose colours are semantic
 * colour-mix expressions rather than numeric world material samples. */
export function addTokenStops(gradient: CanvasGradient, base: string, light: string, dark: string): void {
  const mixes = [68, 84, 100, 88, 76, 62];
  PIGMENT_STOPS.forEach((t, i) => {
    const amount = mixes[i] ?? 100;
    const toward = i < 3 ? light : dark;
    gradient.addColorStop(t, amount === 100 ? base : `color-mix(in srgb, ${base} ${amount}%, ${toward})`);
  });
}
