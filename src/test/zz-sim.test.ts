import { it } from 'vitest';
import { readFileSync } from 'node:fs';
import { installLexicon } from '@/lib/lexicon';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { parley, freshParley } from '@/lib/parley';
import { askOwnQuestion } from '@/lib/dispute';
const read = (f: string) => JSON.parse(readFileSync(`public/lexicon/${f}.json`, 'utf8'));
const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
it('sim', () => {
  installLexicon({ letters: Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map(l => [l, read(l)])), usage: read('usage'), britannica: read('britannica'), web: read('web') });
  let s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
  const lines = JSON.parse(process.env.SIM_LINES ?? '["hello","I think I can","what do you need?","how can I help?","what makes you important?","why?"]');
  const out: string[] = [];
  for (const c of s.characters.filter(x => x.communityId).slice(0, Number(process.env.SIM_N ?? 3))) {
    let talk = freshParley();
    out.push(`--- ${c.entries.findLast(e => e.field === 'Name')?.value} (${c.entries.findLast(e => e.field === 'Occupation')?.value})`);
    for (const q of lines) {
      const p = parley(s, c.id, q, talk); talk = p.parley;
      if (p.handled) { s = p.state; out.push(`> ${q}\n  [P] ${p.reply}`); continue; }
      const r = askOwnQuestion(s, c.id, q); s = r.state; out.push(`> ${q}\n  ${r.reply}`);
    }
  }
  require('node:fs').writeFileSync('/tmp/sim/out.txt', out.join('\n'));
}, 600000);
