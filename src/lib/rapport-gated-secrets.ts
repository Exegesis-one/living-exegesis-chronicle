// What a resident would only tell someone they trust. Pure and derived: secrets are read from
// the fenced ledger (pressure-driven deeds, witnessed crimes) and the mind, never saved, and a
// confession lives only in conversation memory -- it never becomes a historical record.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { ledgerOf } from './events';
import { mindOf } from './mind';

export type SecretKind = 'own-deed' | 'witnessed' | 'doubt' | 'restless';
export interface RapportGatedSecret {
  kind: SecretKind;
  /** First-person confession, no trailing punctuation. */
  text: string;
  /** Trust needed before it is spoken: 3 ordinarily, 4 for their own serious deed. */
  threshold: number;
  eventId?: string;
  /** Spoken confessions stay out of the ledger until submitted as evidence. */
  createsLedgerEntry: false;
}

export const SECRET_TRUST = 3;
export const GRAVE_SECRET_TRUST = 4;

const lower = (t: string) => t.replace(/[.]+$/, '').replace(/^./, x => x.toLowerCase());
const PRESSURE = /^pressure-(deceit|force|compulsion)-(.+)-\d+$/;

function ownDeed(outlet: string, text: string, grave: boolean): string {
  const deed = lower(text);
  if (outlet === 'compulsion') return grave ? `I owe more than I can pay, and I keep going back. Nobody knows how deep` : `I keep losing coin I haven't got, and I tell my people it went on bread`;
  if (outlet === 'force') return grave ? `It was me. When they say no one named the hand — ${deed.split(';')[0]}. I can't take it back` : `That trouble at the well was worse than it looked, and I started it`;
  return grave ? `The coin that went missing — that was my doing. I needed it, and I took it` : `I've been shorting the weights. Only a little. Only when I had to`;
}

export function secretOf(s: AmnesiacState, c: CharacterCard): RapportGatedSecret {
  const ledger = ledgerOf(s);
  // Most recent pressure deed where this resident was the hand (first witness).
  for (let i = ledger.length - 1; i >= 0; i--) {
    const e = ledger[i]!; const m = e.id.match(PRESSURE);
    if (!m || e.witnesses?.[0] !== c.id) continue;
    const grave = /forged|half-senseless|deep in debt/.test(e.text);
    return { kind: 'own-deed', text: ownDeed(m[1]!, e.text, grave), threshold: grave ? GRAVE_SECRET_TRUST : SECRET_TRUST, eventId: e.id, createsLedgerEntry: false };
  }
  const seen = ledger.find(e => e.kind === 'crime' && e.witnesses?.includes(c.id));
  if (seen) return { kind: 'witnessed', text: `I know more than I said about ${lower(seen.text)}`, threshold: SECRET_TRUST, eventId: seen.id, createsLedgerEntry: false };
  const doubt = mindOf(s, c).doubts[0];
  if (doubt) return { kind: 'doubt', text: `I doubt ${doubt}, though I would never say so at the hearth`, threshold: SECRET_TRUST, createsLedgerEntry: false };
  return { kind: 'restless', text: `I have thought of leaving, more than once`, threshold: SECRET_TRUST, createsLedgerEntry: false };
}
