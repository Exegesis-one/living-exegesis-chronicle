// The inputs that person state is made of, recorded as they happen. State such as order habits, compound counts,
// expectations, canon counters and argument records is only ever changed by a few kinds of step; each step is written
// here as one small record in the order it happened, so the state can be rebuilt by replaying the log (native-fold.ts)
// instead of by living through every contact again. A record is [kind, tick, ...fields]:
//   u utterance (its own record is in w.utterances)   e expectation occasion      o overhearing by a child
//   v visitor's accommodation                          x a hearing of a text      c a compound taught by a text
//   d a conversational move tried (native-discourse.ts)   k a broken expectation was spoken of (cleared)   n a canon counter moved                            g an argument-game record   b a birth
import type { NativeCivilization } from './native-civilization';
export type Input = (string | number)[];
export const note = (w: NativeCivilization, kind: string, ...f: (string | number)[]) => { (w.inputs ??= []).push([kind, w.ticks, ...f]); };
