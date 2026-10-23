import { Button } from "@/components/ui/button";
import { useState } from "react";
import { STAT_KEYS, type Character } from "@/lib/game-types";

const LABEL: Record<string, string> = { spiritual: "spirit" };

export function CharacterCard({ c, onAddress }: { c: Character; onAddress: (c: Character) => void }) {
  const [open, setOpen] = useState(false);
  const prev = c.history[c.history.length - 1];
  return (
    <article className="panel p-4 ink-in">
      <header className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            {c.kind === "statue" ? <span className="seal">石</span> : null}
            <h3 className="text-lg leading-tight">{c.name}</h3>
          </div>
          <p className="text-sm italic text-muted-foreground">{c.role}</p>
        </div>
        <Button variant="ghost" className="btn-ghost shrink-0" onClick={() => onAddress(c)}>
          {c.kind === "statue" ? "Question" : "Speak"}
        </Button>
      </header>
      <p className="mt-2 text-sm">{c.traits.join(" · ")}</p>
      <p className="mt-1 text-sm text-muted-foreground">Condition: {c.condition}</p>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
        {STAT_KEYS.map((k) => {
          const v = c.stats[k];
          const d = prev ? v - prev[k] : 0;
          return (
            <div key={k} className="flex items-center gap-2">
              <span className="label w-16">{LABEL[k] ?? k}</span>
              <div className="h-1.5 flex-1 bg-paper-deep">
                <div className={k === "corruption" || k === "fear" ? "h-full bg-vermilion" : "h-full bg-ink"} style={{ width: `${v}%` }} />
              </div>
              <span className="w-8 text-right font-mono text-[10px]">{d ? (d > 0 ? `+${d}` : d) : ""}</span>
            </div>
          );
        })}
      </div>
      <Button variant="ghost" className="label mt-3 hover:text-vermilion" onClick={() => setOpen(!open)}>
        {open ? "— close dossier" : "+ open dossier"}
      </Button>
      {open ? (
        <dl className="mt-2 space-y-1.5 text-sm">
          {[
            ["Belief", c.belief], ["Goal", c.goal], ["Contradiction", c.contradiction],
            ["Relationship", c.relationship], ["Knows", c.knows], ["Does not know", c.doesNotKnow],
            ...(c.kind === "statue" ? [["Bias", c.bias], ["Theory of reality", c.theory]] : []),
          ].map(([k, v]) => v ? (
            <div key={k}><dt className="label">{k}</dt><dd>{v}</dd></div>
          ) : null)}
          {c.memories.length ? (
            <div><dt className="label">Memories</dt>
              <dd><ul className="list-disc pl-4">{c.memories.map((m, i) => <li key={i}>{m}</li>)}</ul></dd></div>
          ) : null}
        </dl>
      ) : null}
    </article>
  );
}
