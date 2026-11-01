/** An authored experimental fixture, not generated biography or world history. */
export type Dependency = 'instrumental' | 'constitutive' | 'associative';
export interface AttentionNode {
  id: string; label: string; conductance: number; initial: number;
  x: number; y: number; words: string;
}
export interface AttentionEdge { from: string; to: string; weight: number; mode: Dependency }
export interface EncounterState { energy: Readonly<Record<string, number>>; turn: number; touched?: string }
export const HORIZON_SIZE = 5;

// Bracketed terms address graph nodes, not branches in a dialogue tree.
export const ALDEN_NODES: readonly AttentionNode[] = [
  { id:'quarry', label:'quarry seam', conductance:.86, initial:.82, x:120,y:80, words:'The quarry seam is opening under the [frost|slate]. I need a sound [wedge] before the stone comes loose. There is [chalk] all through it.' },
  { id:'wedge', label:'wedge', conductance:.9, initial:.37, x:220,y:125, words:'This wedge has split again. The [smith] could mend it, but there is still that [debt]. Even the [grit] gets into the handle.' },
  { id:'smith', label:'smith', conductance:.78, initial:.2, x:305,y:70, words:'The smith has his own winter to get through. I cannot ask for another [wedge] while I owe him that [debt]. He learnt beside my old [master].' },
  { id:'debt', label:'smith debt', conductance:.7, initial:.43, x:340,y:165, words:'Three silver pieces. It sounds small when you say it. But the [cottage] needs its [roof], and the [levy] is due.' },
  { id:'cottage', label:'cottage', conductance:.65, initial:.18, x:350,y:290, words:'The cottage holds together, just. My [mother] still puts a bowl beneath the leak. She will not leave that [chair] by the door.' },
  { id:'roof', label:'roof', conductance:.78, initial:.24, x:475,y:240, words:'A roof is not much of a roof if the rain comes through it. I need [slate], not another promise from the [council]. The [cottage] cannot wait.' },
  { id:'mother', label:'mother', conductance:.57, initial:.09, x:210,y:350, words:'Mother listens for footsteps even now. She keeps my [brother]’s [chair] where it always stood. His [bowl] is on the shelf.' },
  { id:'brother', label:'drowned brother', conductance:.48, initial:.04, x:115,y:430, words:'My brother knew the [weir] better than anyone. That is what I keep coming back to. Mother tends his [grave]; I still cannot move his [chair].' },
  { id:'weir', label:'eastern weir', conductance:.58, initial:.07, x:75,y:310, words:'At the eastern weir, the [river] runs smooth just before it drops. My [brother] used to judge the depth by the stone, not the surface. The [sluice] still needs tending.' },
  { id:'grave', label:'grave', conductance:.42, initial:.02, x:245,y:465, words:'There is no grand inscription on the grave. [Mother|mother] clears the grass. I bring a stone from the [river]. The [sexton] leaves the [churchyard gate|gate] unlatched for us.' },
  { id:'chair', label:'empty chair', conductance:.6, initial:.05, x:330,y:385, words:'The chair is ordinary ash wood. It was my [brother]’s place. [Mother] says moving it would make the room wrong.' },
  { id:'river', label:'river', conductance:.67, initial:.1, x:35,y:390, words:'The river has not changed its course. Some days I can look at it as water. Some days all I see is the [weir].' },
  { id:'levy', label:'winter levy', conductance:.74, initial:.26, x:465,y:105, words:'The levy is counted by the [measure] of stone we take. The [council] calls that fair. It does not count a broken [wedge].' },
  { id:'measure', label:'stone measure', conductance:.84, initial:.16, x:580,y:65, words:'A cartload by the measure, whether the [slate] is sound or crumbling. That is what goes into the [levy].' },
  { id:'council', label:'council', conductance:.62, initial:.11, x:595,y:190, words:'The council remembers our [oath] when it wants the levy. When we ask for [roof] stone, it remembers the [permit]. I carried a [petition] to its [clerk].' },
  { id:'boundary', label:'boundary stones', conductance:.66, initial:.09, x:615,y:355, words:'The boundary stones were here before I worked the [quarry]. Every year we renew the [oath] beside them.' },
  { id:'oath', label:'quarry oath', conductance:.5, initial:.05, x:510,y:365, words:'We swore to keep the common quarry open. I meant it. I thought the [council] meant its part too. Now there is a [permit] for every cart.' },
  { id:'mark', label:'cart mark', conductance:.76, initial:.08, x:685,y:270, words:'The mark on the cart says the [permit] was paid. It says nothing about the stone inside. They check it at the [boundary].' },
  { id:'permit', label:'cart permit', conductance:.72, initial:.13, x:555,y:285, words:'A permit to carry stone from the quarry we keep open ourselves. Another piece of silver before I can mend the [roof]. Another [debt].' },
  { id:'slate', label:'slate', conductance:.9, initial:.31, x:410,y:35, words:'Good slate rings under the hammer. Bad slate falls into [grit]. This seam needs a better [wedge].' },
  { id:'grit', label:'handle grit', conductance:.92, initial:.06, x:140,y:190, words:'Just grit in the handle. The [peddler] sold it to me that way. I do not think there is a story in it.' },
  { id:'peddler', label:'passing peddler', conductance:.8, initial:.01, x:30,y:155, words:'I bought the handle from a passing peddler. I never learnt his name, or where he went. That is all I know.' },
  { id:'chalk', label:'chalk dust', conductance:.95, initial:.04, x:55,y:55, words:'The chalk brushes off. There is a pale [pebble] in my pocket too, if that is what you noticed.' },
  { id:'pebble', label:'pocket pebble', conductance:.87, initial:.01, x:35,y:245, words:'A pebble. I picked it up because it was smooth. No one gave it to me. There is nothing more to it.' },
];
const edge = (from:string,to:string,weight:number,mode:Dependency='associative'):AttentionEdge => ({from,to,weight,mode});
export const ALDEN_EDGES: readonly AttentionEdge[] = [
  edge('quarry','wedge',.65,'instrumental'), edge('wedge','smith',.3,'instrumental'), edge('wedge','debt',.65,'instrumental'),
  edge('smith','debt',.6,'instrumental'), edge('debt','cottage',.65,'constitutive'), edge('debt','roof',.5,'instrumental'),
  edge('cottage','mother',.72,'constitutive'),edge('cottage','roof',.35,'instrumental'),edge('cottage','chair',.48,'constitutive'),
  edge('mother','brother',.78,'constitutive'),edge('brother','mother',.62,'constitutive'),edge('brother','weir',.58,'constitutive'),
  edge('brother','chair',.65,'constitutive'),edge('brother','grave',.55,'constitutive'),edge('chair','mother',.55,'constitutive'),
  edge('chair','brother',.67,'constitutive'),edge('mother','grave',.5,'constitutive'),edge('grave','mother',.5,'constitutive'),
  edge('weir','brother',.68,'constitutive'),edge('weir','river',.4),edge('river','weir',.45),edge('mother','cottage',.48,'constitutive'),
  edge('debt','levy',.4,'instrumental'),edge('levy','council',.65,'instrumental'),edge('levy','measure',.45,'instrumental'),
  edge('measure','levy',.48,'instrumental'),edge('council','oath',.66,'constitutive'),edge('oath','council',.62,'constitutive'),
  edge('oath','boundary',.55,'constitutive'),edge('boundary','oath',.5,'constitutive'),edge('council','permit',.6,'instrumental'),
  edge('permit','debt',.65,'instrumental'),edge('permit','roof',.4,'instrumental'),edge('roof','cottage',.6,'constitutive'),
  edge('roof','slate',.4,'instrumental'),edge('mark','permit',.6,'instrumental'),edge('boundary','mark',.25),
  edge('slate','wedge',.4,'instrumental'),edge('slate','grit',.12),edge('wedge','grit',.1),edge('grit','peddler',.3),
  edge('quarry','chalk',.13),edge('chalk','pebble',.25),
];
export function beginEncounter():EncounterState {
  return { energy:Object.fromEntries(ALDEN_NODES.map(n=>[n.id,n.initial])), turn:0 };
}
const coupling:Record<Dependency,number> = { instrumental:.58, constitutive:1, associative:.35 };
const clamp = (n:number) => Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
/** Synchronous bounded flow. No subject categories, dialogue branches or random state. */
export function advanceEncounter(state:EncounterState, touched:string):EncounterState {
  if (!ALDEN_NODES.some(n=>n.id===touched)) return state;
  let energy:Record<string,number> = {...state.energy};
  const node = ALDEN_NODES.find(n=>n.id===touched);
  if (!node) return state;
  energy[touched] = clamp((energy[touched]??0) + .92*node.conductance);
  for(let step=0;step<3;step++) {
    const incoming:Record<string,number> = {};
    for(const e of ALDEN_EDGES) incoming[e.to]=(incoming[e.to]??0)+(energy[e.from]??0)*e.weight*coupling[e.mode];
    energy=Object.fromEntries(ALDEN_NODES.map(n=> {
      const retained=clamp(energy[n.id]??0)*.78;
      const received=(incoming[n.id]??0)*.25*n.conductance;
      return [n.id,clamp(retained+(1-retained)*received)];
    }));
  }
  return {energy,turn:state.turn+1,touched};
}
export function horizonOf(state:EncounterState):AttentionNode[] {
  return [...ALDEN_NODES].sort((a,b)=>(state.energy[b.id]??0)-(state.energy[a.id]??0)||ALDEN_NODES.indexOf(a)-ALDEN_NODES.indexOf(b)).slice(0,HORIZON_SIZE);
}
export function speakerOf(state:EncounterState):AttentionNode {
  const node=horizonOf(state)[0];
  if(!node) throw new Error('The Alden fixture needs a resident attention node.');
  return node;
}
export function speechParts(words:string):{text:string;target?:string}[] {
  return words.split(/(\[[^\]]+\])/g).filter(Boolean).map(part=> {
    if(!part.startsWith('[')) return {text:part};
    const [text,target]=part.slice(1,-1).split('|');
    const address=(target??text??'').toLowerCase();
    return {text:text??'',target:address};
  });
}