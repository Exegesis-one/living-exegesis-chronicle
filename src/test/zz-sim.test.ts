import { it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { startLesson, lessonTurn } from '@/lib/instruction';
it('sim', () => {
  const s = beginAmnesiac(() => 0.37, 0) as any; const c0 = s.characters.at(-1);
  const c = { ...c0, entries: [...c0.entries, { ...c0.entries[0], field: 'Occupation', value: 'Beachcomber' }] }; s.characters = s.characters.map((x:any)=>x.id===c.id?c:x);
  let { lesson } = startLesson(c);
  for (const q of ['What do you do best','What do beachcombers do?','Not what I asked','But what if the tide changes the shore?','Why does that matter?','Read back through our conversation and tell me if it makes sense']) { const r = lessonTurn(s, c.id, q, lesson); lesson = r.lesson; console.log('>', q, '|', r.reply, r.learned?.name ?? ''); }
});
