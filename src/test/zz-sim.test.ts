import { it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
it('sim', () => {
  const s = beginAmnesiac(() => 0.37, 0) as any; const c = s.characters.find((x:any)=>x.communityId) ?? s.characters.at(-1);
  let mem: any;
  for (const q of ['Hi','Buy a cat','Tell me, would you like to learn something','Lessons','It is free']) { const r: any = answerDialogue(s, c, q, 'lore', mem); mem = r.memory; console.log('>', q, '|', r.body); }
});
