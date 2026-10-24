// Folk philosophy corpus: six public-domain thinkers (Socrates, Hume, Kant, Spinoza,
// William James, Leibniz) rendered as contemporary trade-grounded sayings.
// Characters never name their sources; each resident inherits one school deterministically
// and expresses it through their craft, temper and circumstances. Pure and offline.
import { hash } from './library';
import type { CharacterCard } from './amnesiac';
import { creedOf, lifeOf, moodOf } from './livelihood';

export type Thinker = 'socrates' | 'hume' | 'kant' | 'spinoza' | 'james' | 'leibniz';
export const THINKERS: Thinker[] = ['socrates', 'hume', 'kant', 'spinoza', 'james', 'leibniz'];

/** Situations a resident reasons about; each thinker answers in their own voice. */
export type Situation = 'doubt' | 'cause' | 'belief' | 'self' | 'world' | 'pressed';

const LINES: Record<Thinker, Record<Situation, string[]>> = {
  socrates: {
    doubt: ['Maybe it never happened. But tell me what you saw, and let us find out together.', 'I know less than I seem to. Ask it again, another way, and we will both learn something.'],
    cause: ['Before we blame the weather, let us ask what the weather would say for itself.', 'Every answer I have only opens a better question.'],
    belief: ['I hold it because it has survived every question I could throw at it.', 'A belief that fears questions is already half dead.'],
    self: ['I am still finding out what I am. The work helps.', 'Know yourself, they said. I am still at it.'],
    world: ['This town is a question none of us has finished asking.', 'We argue because the truth is worth the argument.'],
    pressed: ['You push hard. Good. But pushing is not the same as knowing.', 'I have been wrong before. Show me where, and I will thank you.'],
  },
  hume: {
    doubt: ['You are right to doubt it. I only know what I have seen, and I have not seen everything.', 'Belief is a habit of the eyes. My eyes were not there.'],
    cause: ['We see one thing follow another and call it a cause. The net tears, then the fish are gone — but I never saw the tearing take the fish.', 'Habit says the sun rises. Habit has been kind so far.'],
    belief: ['I believe it the way I believe the tide: it has never failed me yet, and yet I would not stake my soul on it.', 'A story told often enough feels true. That is not the same as true.'],
    self: ['When I look for myself I find only this hunger, this work, this tiredness. Bundle of things, no owner in sight.', 'I am whatever I happen to be doing.'],
    world: ['The world does not owe us reasons. It just keeps happening.', 'Custom runs this town more than any law.'],
    pressed: ['I cannot prove it to you. I can only tell you what I have seen and let you weigh it.', 'Certainty is a warm coat. I have never owned one.'],
  },
  kant: {
    doubt: ['Whether it happened or not, something in me needed it to have happened. That much is real.', 'I cannot show you the thing itself. I can only show you the shape it left in me.'],
    cause: ['Everything that happens has a reason — but some reasons only exist in the way we are made to look.', 'The mind adds the thread; the world only supplies the cloth.'],
    belief: ['I hold it because a person must stand somewhere, and this ground does not shift when I do.', 'Some things I believe because believing them makes me able to act at all.'],
    self: ['There is the me you see mending nets, and the me that watches the mending. I answer for both.', 'I am bound by laws I gave myself. That is the only freedom I know.'],
    world: ['We never meet the world bare. We meet it already wearing the clothes our minds made for it.', 'The stars above and the duty within — both keep me honest.'],
    pressed: ['You can shake my story but not the ground it stands on. That ground is not in the world; it is in how I must think.', 'Press all you like. Some truths are load-bearing.'],
  },
  spinoza: {
    doubt: ['It happened the way everything happens: because the whole of things could not have gone otherwise.', 'Doubt it if you like. The world does not need our permission to be what it is.'],
    cause: ['Nothing here is chance. The rot, the rain, my temper — all of it follows from what came before, link by link.', 'We call things accidents when we cannot see their causes. The causes are there all the same.'],
    belief: ['I do not believe in it the way one believes a rumour. I understand it the way one understands a knot.', 'The more I understand why things happen, the less I hate them for happening.'],
    self: ['I am a way the world has of mending nets for a while. When the mending stops, the world goes on.', 'My anger is not mine to command; it rises from causes I did not choose. Knowing that is the beginning of being free of it.'],
    world: ['The sea, the town, you, me — one thing, wearing many faces.', 'Nothing is good or bad in itself. The net does not hate the fish.'],
    pressed: ['Strike me if you must. It will be because of what you are, not because of what I said.', 'I am not afraid of your doubt. Everything finite gets doubted eventually.'],
  },
  james: {
    doubt: ['Maybe it did not happen. But believing it gets me out of bed, and a belief that works is true enough to use.', 'The proof of a thing is in what it does. Watch what it does.'],
    cause: ['Ask not where a thing came from but where it is going. That is where its meaning lives.', 'A cause is just a handle we grab to steer by.'],
    belief: ['I believe it because my life goes better when I do. That is not weakness; that is how believing works.', 'Some truths have to be lived before they can be checked.'],
    self: ['I am a stream, not a stone. Yesterday\'s me is already downstream.', 'Habit is the ballast of the boat. I choose my habits before they choose me.'],
    world: ['The world is still being made, and our choices are some of the tools making it.', 'There is more going on here than any one of us can see. Keep the door open.'],
    pressed: ['You want certainty first and living second. I have always done it the other way round.', 'Try the belief on. If your days fit it better, keep it.'],
  },
  leibniz: {
    doubt: ['It happened, and everything that happens happens for a sufficient reason, even when the reason is hidden from us.', 'Nothing is without its reason. That it is strange to you only means the reason is not yet found.'],
    cause: ['Every smallest thing here mirrors the whole: the tide in a tidepool, the town in a quarrel.', 'Each of us is a little mirror of the whole world, and no two mirrors show it from the same angle.'],
    belief: ['Of all the ways this town could have gone, it went this way — and there is a reason this way was chosen.', 'I hold it because it fits the whole pattern better than the doubt does.'],
    self: ['I carry my whole past folded inside me, and my whole future too, like a seed carries the tree.', 'Nothing in me is wasted. Even the bad years are doing work I cannot see.'],
    world: ['This is not a perfect world, but it is the best that could be made from everything that had to be reckoned with.', 'Look closely: there is order under the mess, all the way down.'],
    pressed: ['Your doubt has a reason too. Find it, and you will find part of the answer.', 'The reason is there. I may die without knowing it, but it is there.'],
  },
};

/** The school a character thinks in: seeded by identity, bent by their drive. */
export function thinkerOf(c: CharacterCard): Thinker {
  const drive = lifeOf(c).drive;
  const base = hash(c.id);
  // Drives pull toward kindred schools: reverence→leibniz/spinoza, restitution→kant,
  // autonomy→hume, mastery→socrates, provision→james, kinship→james/spinoza.
  const lean: Record<string, Thinker[]> = {
    reverence: ['leibniz', 'spinoza'],
    restitution: ['kant', 'socrates'],
    autonomy: ['hume', 'james'],
    mastery: ['socrates', 'kant'],
    provision: ['james', 'hume'],
    kinship: ['spinoza', 'james'],
  };
  const pool = lean[drive] ?? THINKERS;
  return pool[base % pool.length]!;
}

/** A philosophical line for a situation, voiced through trade and temper. */
export function philosophyLine(c: CharacterCard, situation: Situation, n = 0): string {
  const thinker = thinkerOf(c);
  const pool = LINES[thinker][situation];
  let line = pool[(hash(c.id + situation) + n) % pool.length]!;
  const mood = moodOf(c);
  if (mood.temper === 'desperate') line = line.replace(/\.$/, ' — and I have no strength left to pretend otherwise.');
  else if (mood.temper === 'aggrieved') line = line.replace(/\.$/, ', though few here want to hear it.');
  const creed = creedOf(c);
  if (situation === 'belief' && creed && creed.held === 'believes') line += ` It is why I hold that ${creed.tenet.replace(/^./, m => m.toLowerCase())}.`;
  return line;
}
