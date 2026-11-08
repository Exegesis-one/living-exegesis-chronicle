import { useEffect, useState } from "react";
import { SPRITE, spriteOf, type Glimpse } from "@/lib/genesis-glimpses";

const INK = ["var(--ink)", "var(--indigo)", "var(--vermilion)", "var(--paper)"];

export function PixelSprite({ g, size = 192 }: { g: Pick<Glimpse, "kind" | "seed">; size?: number }) {
  const px = spriteOf(g);
  return (
    <svg viewBox={`0 0 ${SPRITE} ${SPRITE}`} width={size} height={size} shapeRendering="crispEdges" style={{ imageRendering: "pixelated" }} aria-hidden>
      {px.map((c, i) => c < 0 ? null : <rect key={i} x={i % SPRITE} y={Math.floor(i / SPRITE)} width={1} height={1} fill={INK[c]} />)}
    </svg>
  );
}

/** Shuffles through real glimpses of the world being generated; `final` locks onto the Scholar. */
export function GenesisShuffle({ glimpses, progress, final }: { glimpses: Glimpse[]; progress: number; final?: Glimpse | undefined }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (final) return; const t = setInterval(() => setI(n => n + 1), 260); return () => clearInterval(t); }, [final]);
  const noise = { kind: (["animal", "plant", "person", "object", "house"] as const)[i % 5] ?? "animal", seed: `static-${i}` };
  const shown = final ?? glimpses[i % Math.max(1, glimpses.length)] ?? noise;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-paper-deep" role="status" aria-live="polite" aria-label="The world is being generated">
      <div className={`border-4 border-ink bg-paper p-4 ${final ? "outline outline-4 outline-vermilion" : ""}`}>
        <PixelSprite g={shown} />
      </div>
      <div className="h-3 w-64 border-2 border-ink bg-paper" style={{ imageRendering: "pixelated" }}>
        <div className="h-full bg-vermilion" style={{ width: `${Math.round(progress * 100)}%`, transition: "width 120ms steps(4)" }} />
      </div>
    </main>
  );
}
