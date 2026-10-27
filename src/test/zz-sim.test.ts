import { it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
it('sim', () => {
  const s = beginAmnesiac(() => 0.37, 0) as any; const c = s.characters.find((x:any)=>x.communityId) ?? s.characters.at(-1);
  let mem: any;
  for (const q of ['Hi','Buy a cat','Tell me, would you like to learn something','Lessons','It is free']) { const r: any = (answerDialogue as any)(s, c.id, q, mem); mem = r.memory ?? r.conversation ?? mem; console.log('>', q, '\n ', r.reply ?? r.text ?? JSON.stringify(r).slice(0,200)); }
});
