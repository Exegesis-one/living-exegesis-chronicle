// Browser-safe conflict rules. Mechanical consequences are applied once; prose remains editable.
import { characterName, characterStats, FIELDS, flipCoin, omen, type AmnesiacState, type CharacterCard, type SheetEntry } from './amnesiac';

export type ConflictAction = 'attack' | 'guard' | 'feat' | 'flee';
export const CONFLICT_ACTIONS: [ConflictAction, string][] = [['attack', 'Melee / ranged attack'], ['guard', 'Defensive guard'], ['feat', 'Special feat'], ['flee', 'Withdraw / flee']];
const die = (sides: number, random: () => number) => 1 + Math.floor(Math.max(0, Math.min(0.999999, random())) * sides);
const stat = (c: CharacterCard, section: 'Combat' | 'Skills', field: string, fallback = 0) => {
  const n = Number(characterStats(c, section).find(x => x.field === field)?.value);
  return Number.isFinite(n) ? n : fallback;
};
export function combatVitals(c: CharacterCard) {
  const max = Math.max(1, stat(c, 'Combat', 'Hit Points', 10));
  const gear = (field: string) => [...c.entries].reverse().find(e => e.section === 'Inventory' && e.field === field)?.value ?? 'Unknown';
  return { max, hp: Math.max(0, max - (c.wounds ?? 0)), ac: stat(c, 'Combat', 'Armor Class', 10) + (c.guarding ? 2 : 0), attack: stat(c, 'Combat', 'Attack Bonus'), damage: characterStats(c, 'Combat').find(x => x.field === 'Damage')?.value ?? '1d4', weapon: gear('Weapon'), armor: gear('Armor') };
}
export function damageRoll(notation: string, random: () => number = Math.random) {
  const m = notation.trim().match(/^(\d{1,2})d(\d{1,3})(?:\s*([+-])\s*(\d{1,2}))?$/i);
  if (!m) return { value: die(4, random), notation: '1d4 (fallback)' };
  const count = Math.max(1, Math.min(10, Number(m[1]))), sides = Math.max(2, Math.min(100, Number(m[2])));
  const modifier = Number(m[4] ?? 0) * (m[3] === '-' ? -1 : 1);
  return { value: Math.max(0, Array.from({ length: count }, () => die(sides, random)).reduce((a, b) => a + b, 0) + modifier), notation: `${count}d${sides}${modifier ? `${modifier > 0 ? '+' : ''}${modifier}` : ''}` };
}
export function resolveConflict(s: AmnesiacState, input: { actorId: string; targetId: string; action: ConflictAction; skill?: string; trauma?: boolean }, random: () => number = Math.random): AmnesiacState {
  const actor = s.characters.find(c => c.id === input.actorId), target = s.characters.find(c => c.id === input.targetId);
  if (!s.current || s.conflict || !actor || !target || actor.id === target.id || combatVitals(actor).hp === 0) return s;
  if (input.action !== 'flee' && combatVitals(target).hp === 0) return s;
  const a = combatVitals(actor), t = combatVitals(target), o = omen(s.current.text);
  const name = characterName(actor, s.characters.indexOf(actor)), foe = characterName(target, s.characters.indexOf(target));
  const citation = { text: s.current.text, cite: s.current.cite, note: '' };
  let updatedActor = { ...actor, guarding: false }, updatedTarget = { ...target };
  const details: string[] = [`Omen: ${o}${o === 'favourable' ? ' · +2 momentum' : ''}`];
  let outcome = '', injury = '';
  const skill = FIELDS.Skills.includes(input.skill ?? '') ? input.skill ?? 'Strength' : 'Strength';
  const entry = (section: 'Injuries' | 'Conditions', field: string, value: string): SheetEntry => ({ section, field, value, points: null, citation: { ...citation, note: value }, chapter: s.chapter });
  if (input.action === 'guard') {
    updatedActor.guarding = true;
    details.push(`Armor Class ${a.ac - (actor.guarding ? 2 : 0)} → ${a.ac - (actor.guarding ? 2 : 0) + 2}`);
    outcome = `${name} takes a defensive stance against ${foe}. The guard holds until their next action.`;
  } else {
    const natural = die(20, random), momentum = o === 'favourable' ? 2 : 0;
    const bonus = input.action === 'attack' ? a.attack : stat(actor, 'Skills', input.action === 'flee' ? 'Quickness' : skill);
    const total = natural + bonus + momentum;
    const difficulty = input.action === 'attack' ? t.ac : die(20, random) + stat(target, 'Skills', input.action === 'flee' ? 'Quickness' : skill);
    details.push(`D20 ${natural} + ${bonus} + ${momentum} = ${total} vs ${input.action === 'attack' ? 'AC' : 'opposed roll'} ${difficulty}`);
    let success = input.action === 'attack' && natural === 20 ? true : input.action === 'attack' && natural === 1 ? false : total > difficulty;
    if (total === difficulty && !(input.action === 'attack' && (natural === 1 || natural === 20))) {
      const face = flipCoin(random); success = face === 'Heads'; details.push(`Coin of Fate: ${face}`);
    }
    if (input.action === 'attack' && success) {
      const damage = damageRoll(a.damage, random);
      updatedTarget.wounds = (target.wounds ?? 0) + damage.value;
      const hp = combatVitals(updatedTarget).hp;
      details.push(`${damage.notation}: ${damage.value} damage · HP ${t.hp} → ${hp}`);
      outcome = `${name} strikes ${foe} for ${damage.value} damage.${hp === 0 ? ` ${foe} falls, unable to continue the conflict.` : ` ${foe} remains standing.`}`;
      if (natural === 20 || hp === 0) {
        injury = FIELDS.Injuries[die(7, random) - 1] ?? 'Torso';
        const value = `${natural === 20 ? 'Critical wound' : 'Incapacitating wound'} to ${injury.toLowerCase()}.`;
        updatedTarget.entries = [...target.entries, entry('Injuries', injury, value)];
        outcome += ` ${value}`; details.push(`Injury: ${injury}`);
        if (input.trauma && o === 'ill') {
          const condition = ['Derealization', 'PTSD', 'Phobia'][die(3, random) - 1] ?? 'Phobia';
          updatedTarget.entries = [...updatedTarget.entries, entry('Conditions', condition, `A suggested ${condition.toLowerCase()} following this clash; the MC may reinterpret it.`)];
          outcome += ` The ominous passage suggests ${condition.toLowerCase()}.`; details.push(`Condition: ${condition}`);
        }
      }
    } else if (input.action === 'attack') outcome = `${name}'s strike fails to break ${foe}'s defence.`;
    else if (input.action === 'flee') outcome = success ? `${name} escapes ${foe} and leaves the clash behind.` : `${foe} cuts off ${name}'s escape.`;
    else outcome = success ? `${name} gains a tactical opening against ${foe} through ${skill.toLowerCase()}.` : `${foe} counters ${name}'s ${skill.toLowerCase()} maneuver.`;
    if (o === 'ill') outcome += ' The clash leaves a counter-opening: footing shifts and the next move is exposed.';
  }
  const heading = `${name} — ${CONFLICT_ACTIONS.find(([key]) => key === input.action)?.[1] ?? 'Conflict'}`;
  return { ...s, characters: s.characters.map(c => c.id === actor.id ? updatedActor : c.id === target.id ? updatedTarget : c), conflict: { heading, draft: outcome, details, citation, chapter: s.chapter, phase: s.phase } };
}
export function inscribeConflict(s: AmnesiacState, text: string): AmnesiacState {
  const pending = s.conflict;
  if (!pending || !text.trim()) return s;
  const { conflict: _conflict, ...rest } = s;
  return { ...rest, journal: [...s.journal, { chapter: pending.chapter, phase: pending.phase, heading: pending.heading, text: `${text.trim()}\n\n${pending.details.join('\n')}`, citation: { ...pending.citation, note: text.trim() } }] };
}