import { useEffect, useState } from 'react';
import { Swords, Shield, Footprints, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { addCharacter, characterName, characterStats, type AmnesiacState } from '@/lib/amnesiac';
import { combatVitals, CONFLICT_ACTIONS, inscribeConflict, resolveConflict, type ConflictAction } from '@/lib/conflict';

export function Conflict({ s, setS }: { s: AmnesiacState; setS: (s: AmnesiacState) => void }) {
  const [actorId, setActorId] = useState(s.characters[0]?.id ?? '');
  const [targetId, setTargetId] = useState(s.characters[1]?.id ?? '');
  const [action, setAction] = useState<ConflictAction>('attack');
  const [skill, setSkill] = useState('');
  const [trauma, setTrauma] = useState(false);
  const [draft, setDraft] = useState(s.conflict?.draft ?? '');
  useEffect(() => { setDraft(s.conflict?.draft ?? ''); }, [s.conflict?.draft]);
  const actor = s.characters.find(c => c.id === actorId) ?? s.characters[0];
  const target = s.characters.find(c => c.id === targetId && c.id !== actor?.id) ?? s.characters.find(c => c.id !== actor?.id);
  const icons = { attack: Swords, guard: Shield, feat: Sparkles, flee: Footprints };
  return <section className="space-y-4 border-t-2 border-ink pt-4" aria-label="Combat and conflict">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl">Combat & Conflict</h2><Button size="sm" variant="outline" onClick={() => setS(addCharacter(s))}>+ Character</Button></div>
    <div className="grid gap-3 sm:grid-cols-2">
      {([['Acting character', actor, true], ['Adversary', target, false]] as const).map(([label, c, isActor]) => {
        const v = c ? combatVitals(c) : null;
        return <div key={label} className="min-w-0 space-y-2">
          <label className="label">{label}<select className="field mt-1" aria-label={label} value={c?.id ?? ''} onChange={e => isActor ? setActorId(e.target.value) : setTargetId(e.target.value)}>
            {!c && <option value="">No character</option>}
            {s.characters.filter(x => isActor || x.id !== actor?.id).map((x) => <option key={x.id} value={x.id}>{characterName(x, s.characters.indexOf(x))}</option>)}
          </select></label>
          {v && <><div className="flex flex-wrap gap-x-4 gap-y-1 text-sm"><span className="font-display text-vermilion">HP {v.hp} / {v.max}</span><span>AC {v.ac}{c?.guarding ? ' · guarded' : ''}</span><span>Attack {v.attack >= 0 ? '+' : ''}{v.attack}</span><span>{v.damage}</span></div><progress aria-label={`${label} hit points`} value={v.hp} max={v.max} className="h-2 w-full accent-vermilion" /><p className="text-sm text-muted-foreground">Weapon: {v.weapon} · Armor: {v.armor}</p></>}
        </div>;
      })}
    </div>
    <div className="grid grid-cols-2 gap-2">{CONFLICT_ACTIONS.map(([key, label]) => { const Icon = icons[key]; return <Button key={key} className="h-auto min-h-10 whitespace-normal" variant={key === action ? 'default' : 'outline'} onClick={() => setAction(key)}><Icon className="size-4 shrink-0" />{label}</Button>; })}</div>
    {action === 'feat' && <label className="label">Contested skill<select className="field mt-1" aria-label="Contested skill" value={skill} onChange={e => setSkill(e.target.value)}><option value="">Raw effort (unskilled, +0)</option>{actor && characterStats(actor, 'Skills').map(r => <option key={r.field} value={r.field}>{r.field} ({r.value})</option>)}</select></label>}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={trauma} onChange={e => setTrauma(e.target.checked)} />Severe trauma conditions</label>
    {!s.current && !s.conflict && <p className="text-sm text-muted-foreground">No passage on the desk.</p>}
    {!target && <p className="text-sm text-muted-foreground">No adversary card.</p>}
    <Button disabled={!s.current || !!s.conflict || !actor || !target || combatVitals(actor).hp === 0 || (action !== 'flee' && combatVitals(target).hp === 0)} onClick={() => { if (actor && target) setS(resolveConflict(s, { actorId: actor.id, targetId: target.id, action, skill, trauma })); }}>Resolve conflict</Button>
    {s.conflict && <div className="space-y-3 border-l-2 border-vermilion pl-3" aria-live="polite">
      <h3 className="text-lg">{s.conflict.heading}</h3>
      <ul className="space-y-1 font-mono text-xs">{s.conflict.details.map((d, i) => <li key={i}>{d}</li>)}</ul>
      <blockquote className="text-sm italic text-indigo">“{s.conflict.citation.text}”<footer className="label not-italic">{s.conflict.citation.cite}</footer></blockquote>
      <textarea className="field" aria-label="Conflict outcome" rows={5} value={draft} onChange={e => { setDraft(e.target.value); if (s.conflict) setS({ ...s, conflict: { ...s.conflict, draft: e.target.value } }); }} />
      <Button disabled={!draft.trim()} onClick={() => setS(inscribeConflict(s, draft))}>Inscribe to Journal</Button>
    </div>}
  </section>;
}