/**
 * Blind Interrogation v1 — the player meets three witnesses of one braid
 * (cottage-braid.ts) and may only: press on a word, or confront a witness
 * with something another witness said. No hints, no scores, no workbench.
 * Every answer is the witness's own orientation; ignorance is bounded and
 * voiced, never a lore dump. Pure and deterministic.
 */

export type WitnessId = 'elder' | 'reeve' | 'bran';

/** Surface word -> term key. Only these words are pressable. */
export const ALIASES: Record<string, string> = {
  bran: 'bran', "bran's": 'bran', pin: 'pin', pins: 'pin', fourth: 'fourth', four: 'fourth',
  section: 'section', sections: 'section', length: 'section', bank: 'bank', ditch: 'ditch',
  pegs: 'pegs', peg: 'pegs', lintel: 'pegs', five: 'five', reeve: 'reeve', hob: 'reeve',
  dorken: 'dorken', blade: 'dorken', brother: 'brother', ned: 'brother', water: 'water',
  midday: 'midday', tablet: 'tablet', post: 'post', cuts: 'post', notch: 'post', soup: 'soup',
  mud: 'mud', clay: 'mud', silt: 'mud', fine: 'fine', mark: 'fine', smith: 'smith',
  breach: 'breach', household: 'household', households: 'household', wire: 'wire', rod: 'rod',
};

export interface Witness {
  id: WitnessId;
  name: string;
  look: string;            // Scholar's sensory note only
  opening: string;         // begins from current concern
  answers: Record<string, string>;
  unknown: string;         // voiced bounded ignorance
  /** reply when confronted with another witness's claim */
  confront: Record<string, string>;
}

/** Claims a player can carry to another witness (quoted from an answer). */
export interface Claim { id: string; by: WitnessId; term: string; quote: string }

export const CLAIMS: Claim[] = [
  { id: 'reeve-five', by: 'reeve', term: 'section', quote: 'Every household answers for its own length. Five households, five lengths.' },
  { id: 'reeve-fine', by: 'reeve', term: 'fine', quote: 'A length not cleared by midday is marked against the house.' },
  { id: 'elder-brother', by: 'elder', term: 'brother', quote: 'Ned went into the fourth in the breach year and the bank kept him.' },
  { id: 'elder-pegs', by: 'elder', term: 'pegs', quote: 'One peg for each of us that can lift. The fourth is new.' },
  { id: 'bran-smith', by: 'bran', term: 'smith', quote: "The smith wouldn't give the pin till Mother's wire was paid for." },
  { id: 'bran-alone', by: 'bran', term: 'dorken', quote: "You can't lift a dorken by yourself. It takes two, one each side." },
];

export const WITNESSES: Record<WitnessId, Witness> = {
  elder: {
    id: 'elder', name: 'The old woman by the hearth',
    look: 'Stooped. Grey clay under every nail, dried in the creases of her knuckles. She keeps glancing at the door.',
    opening: 'Bran is not back. The soup already tastes of ditch, and the reeve will want the fourth by midday.',
    answers: {
      bran: "My grandson. Sent down the lower ditch for the spare pin. He's a good boy but he dawdles at the smith.",
      soup: 'Everything tastes of ditch this week. The water comes up through the floor when the bank is low.',
      ditch: 'It silts. Every autumn it silts, and if it is not lifted the water stands against the bank.',
      fourth: "Our length. The fourth section is ours. It was my brother's before it was ours.",
      section: "The bank is cut into lengths. One for each house. Ours is the fourth — don't ask me who decided that, it was before my mother.",
      reeve: 'Hob. He walks the bank with his rod and his tablet. He is fair, which is worse than kind.',
      midday: 'By midday every length must be lifted, or the reeve marks it.',
      pegs: 'One peg for each of us that can lift. The fourth is new. We cut it for Bran this spring.',
      five: 'Five pegs. There used to be five of us who could lift, and then four, and now five again if Bran counts.',
      brother: 'Ned went into the fourth in the breach year and the bank kept him. We do not speak of it at table.',
      breach: 'The year the bank opened. The water went through the lower houses. I will not tell it twice.',
      dorken: 'The lifting blade. Two people, one each side of the curve. A house without two lifters is a house that owes.',
      wire: "Bran's mother bound it when it split. Brass is dear but a new blade is dearer.",
      mud: 'The grey clay. It holds to the blade like grief. You lift it, it comes back.',
      pin: 'The pin holds the blade to the shank. Without it the dorken is two sticks and a curve.',
      water: 'Higher every day this week. Higher than my knee at the post this morning.',
      fine: "A mark against the house. Three marks and the house loses its say at the reckoning. We've two.",
      post: "Hob's post. He cuts it when the water reaches. Don't touch it.",
      household: 'A house is whoever sleeps under one roof and lifts one length.',
    },
    unknown: "I don't know about that. Ask Hob — he knows the things that are written.",
    confront: {
      'reeve-five': 'Five lengths, aye. And who chose that ours would be the one that killed Ned? Nobody chose. It was always ours.',
      'reeve-fine': 'He will mark us. He has to. If he did not, every house would be late.',
      'bran-smith': '…The wire. So that is why. I told her brass was too dear.',
      'bran-alone': 'He is right. That is why the pin matters. Without the pin there is only one blade in this house that works, and two of us to lift it.',
    },
  },
  reeve: {
    id: 'reeve', name: 'The man with the rod',
    look: 'Tall, mud to the thigh in rings, not streaks. An ash pole notched at intervals. A wax tablet hangs at his belt, ruled in five rows.',
    opening: "Bran back yet? Then we're short the fourth section.",
    answers: {
      bran: "Old Agna's grandson. He lifts for the fourth now. If he's not on the bank, the fourth is one short.",
      fourth: 'The fourth length from the sluice. It belongs to the house by the willow. Always has.',
      section: 'Every household answers for its own length. Five households, five lengths. That way no one can say another man let the water in.',
      bank: 'The bank is all of ours and none of ours. Each length is someone\'s.',
      rod: 'I push it in until it stops. Where the mud rings it, that is how much silt sits in the channel.',
      tablet: 'Five rows, one for each length. A line is a length lifted. A cross is a length not.',
      fine: 'A length not cleared by midday is marked against the house. I do not like it. The bank does not care whether I like it.',
      midday: 'The water turns at midday. After that, no one can stand in the channel.',
      post: 'I cut the post where the water reaches. Five cuts this autumn. The fourth was last night.',
      water: "Highest since the breach year. That's what the fourth cut means.",
      breach: 'Before I held the rod. The fourth length opened. The old woman lost her brother in it. That is why the fourth has the newest peg in the village.',
      brother: "I didn't know him. I know his name is on the post — the first cut, under the moss.",
      mud: 'Silt. It comes down from the high ground every autumn. You cannot stop it. You can only lift it.',
      dorken: 'Two lifters to a dorken. A house with one lifter is half a house on the bank.',
      ditch: 'The ditch feeds the bank. Silt the ditch and the water climbs the bank instead of running.',
      household: 'A house is a length. That is all the bank knows of you.',
      reeve: 'That is me. I keep the count. I do not lift.',
      five: 'Five houses, five lengths, five rows. If there were six houses we would cut the bank again.',
    },
    unknown: 'That is not the bank\'s business, so it is not mine.',
    confront: {
      'elder-brother': 'I know. Everyone knows. It does not change the count.',
      'elder-pegs': 'Then let the new peg come up the bank, pin in hand, before midday.',
      'bran-smith': "So the boy's late over a debt. That's between the house and the smith. The tablet only knows the length.",
      'bran-alone': 'He is right. Which is why I said short.',
    },
  },
  bran: {
    id: 'bran', name: 'The boy with the iron pin',
    look: 'Soaked to the waist. Grey clay on one side only, where he fell. He holds a long iron pin against his chest like it might be taken.',
    opening: "I've got it! I've got the pin. Don't tell Hob I was at the smith that long.",
    answers: {
      pin: 'For the dorken. The old one sheared. Without it Gran and me can\'t lift.',
      smith: "The smith wouldn't give the pin till Mother's wire was paid for. I had to wait for him to count.",
      wire: "Mother bound the blade with brass when it cracked. We never paid him for it. He remembered.",
      reeve: "Hob. He's got a cross for us already on his tablet. Two more and Gran says we lose our say.",
      dorken: "You can't lift a dorken by yourself. It takes two, one each side.",
      fourth: "That's ours. Gran won't let me stand on the far end of it. I don't know why.",
      brother: "Gran's brother? I never met him. She doesn't say his name.",
      pegs: 'The new one is mine. Gran cut it when I got tall enough to hold a grip.',
      bank: 'Everyone goes up when the water comes. Even the girls from the mill.',
      mud: 'It sucks your boots. I fell twice. Don\'t tell Gran.',
      midday: "I have to be up by midday. I'm going, I'm going.",
      water: "It was up to the fourth cut on Hob's post when I passed. That's high, isn't it?",
      post: "Hob cuts it. I'm not allowed to touch it.",
      five: "Five what? Oh — pegs? I'm the fifth. I mean, I'm the new one.",
    },
    unknown: "I don't know. I'm only just tall enough to lift.",
    confront: {
      'reeve-five': "He always says that. Five lengths. But ours is the only one Gran's scared of.",
      'reeve-fine': "I know! I KNOW. That's why I ran.",
      'elder-brother': "…That's why she won't let me on the far end.",
      'elder-pegs': "I'm the fourth peg? I thought I was the fifth. I counted wrong.",
    },
  },
};

export function termOf(word: string): string | undefined {
  const w = word.toLowerCase().replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');
  return ALIASES[w] ?? ALIASES[w.replace(/'s$/, '')];
}

export function ask(w: WitnessId, term: string): string {
  const wit = WITNESSES[w];
  return wit.answers[term] ?? wit.unknown;
}

/** Claims this answer makes carryable. */
export function claimsIn(w: WitnessId, term: string): Claim[] {
  return CLAIMS.filter(c => c.by === w && c.term === term);
}

export function confront(w: WitnessId, claimId: string): string {
  const c = CLAIMS.find(x => x.id === claimId);
  if (!c) return WITNESSES[w].unknown;
  if (c.by === w) return 'I said that, aye.';
  return WITNESSES[w].confront[claimId] ?? `${WITNESSES[w].unknown}`;
}

/* ---------- Silent telemetry: what the player did, never shown during play ---------- */
export type LogEntry =
  | { t: number; kind: 'meet'; who: WitnessId }
  | { t: number; kind: 'ask'; who: WitnessId; term: string; known: boolean }
  | { t: number; kind: 'confront'; who: WitnessId; claim: string }
  | { t: number; kind: 'reflect'; noticed: string; happening: string; ah: string };
