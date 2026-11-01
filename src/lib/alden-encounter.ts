/** An authored experimental fixture, not generated biography or world history. */
export type Dependency = 'instrumental' | 'constitutive' | 'associative';
export interface AttentionNode {
  id: string; label: string; conductance: number; initial: number;
  x: number; y: number; words: string;
}
export interface AttentionEdge { from: string; to: string; weight: number; mode: Dependency }
export interface EncounterState { energy: Readonly<Record<string, number>>; turn: number; touched?: string; spoken?: readonly string[] }
export const HORIZON_SIZE = 5;

// Bracketed terms address graph nodes, not branches in a dialogue tree.
const fixtureNodes: readonly AttentionNode[] = [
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
  { id:'river', label:'river', conductance:.67, initial:.1, x:35,y:390, words:'The river has not changed its course. Some days I can look at it as water. Some days all I see is the [weir]. There was a [cut rush|rush] on the bank this morning.' },
  { id:'levy', label:'winter levy', conductance:.74, initial:.26, x:465,y:105, words:'The levy is counted by the [measure] of stone we take. The [council] calls that fair. It does not count a broken [wedge].' },
  { id:'measure', label:'stone measure', conductance:.84, initial:.16, x:580,y:65, words:'A cartload by the measure, whether the [slate] is sound or crumbling. That is what goes into the [levy].' },
  { id:'council', label:'council', conductance:.62, initial:.11, x:595,y:190, words:'The council remembers our [oath] when it wants the levy. When we ask for [roof] stone, it remembers the [permit]. I carried a [petition] to its [clerk].' },
  { id:'boundary', label:'boundary stones', conductance:.66, initial:.09, x:615,y:355, words:'The boundary stones were here before I worked the [quarry]. Every year we renew the [oath] beside them.' },
  { id:'oath', label:'quarry oath', conductance:.5, initial:.05, x:510,y:365, words:'We swore to keep the common quarry open. I meant it. I thought the [council] meant its part too. Now there is a [permit] for every cart.' },
  { id:'mark', label:'cart mark', conductance:.76, initial:.08, x:685,y:270, words:'The mark on the cart says the [permit] was paid. It says nothing about the stone inside. They check it at the [boundary].' },
  { id:'permit', label:'cart permit', conductance:.72, initial:.13, x:555,y:285, words:'A permit to carry stone from the quarry we keep open ourselves. Another piece of silver before I can mend the [roof]. Another [debt]. They check its [seal] against the cart’s [mark].' },
  { id:'slate', label:'slate', conductance:.9, initial:.31, x:410,y:35, words:'Good slate rings under the hammer. Bad slate falls into [grit]. This seam needs a better [wedge].' },
  { id:'grit', label:'handle grit', conductance:.92, initial:.06, x:140,y:190, words:'Just grit in the handle. The [peddler] sold it to me that way. I do not think there is a story in it.' },
  { id:'peddler', label:'passing peddler', conductance:.8, initial:.01, x:30,y:155, words:'I bought the handle from a passing peddler. I never learnt his name, or where he went. That is all I know.' },
  { id:'chalk', label:'chalk dust', conductance:.95, initial:.04, x:55,y:55, words:'The chalk brushes off. There is a pale [pebble] in my pocket too, if that is what you noticed.' },
  { id:'pebble', label:'pocket pebble', conductance:.87, initial:.01, x:35,y:245, words:'A pebble. I picked it up because it was smooth. No one gave it to me. There is nothing more to it.' },
  { id:'bowl', label:'brother’s bowl', conductance:.65, initial:.01, x:65,y:565, words:'His bowl has a chip where he knocked it against the [chair]. Mother sets it out on the evening of the [bell]. I put it away again.' },
  { id:'coat', label:'river coat', conductance:.64, initial:.01, x:210,y:585, words:'We found his coat snagged below the [sluice]. The [rope] was in its pocket, dry inside the fold. I have never decided what that tells us.' },
  { id:'rope', label:'knotted rope', conductance:.73, initial:.02, x:370,y:560, words:'He showed me how to test the rope before crossing the [bridge]. My [master] taught the same knot for hauling stone. I can still tie it without looking.' },
  { id:'bridge', label:'timber bridge', conductance:.77, initial:.02, x:525,y:520, words:'The bridge joins the quarry path to the [weir]. One [plank] gives under your foot. I named it in the [petition], not just the roof.' },
  { id:'plank', label:'loose plank', conductance:.82, initial:.01, x:700,y:475, words:'The loose plank is on the downstream side. The [carpenter] says the pins need replacing. The [clerk] asked whether it was common timber or private.' },
  { id:'carpenter', label:'carpenter', conductance:.76, initial:.01, x:740,y:585, words:'She could repair the [bridge] in a morning if someone brought the timber. She mended the [churchyard gate|gate] without asking whose grief used it.' },
  { id:'crossing', label:'last crossing', conductance:.55, initial:.01, x:70,y:695, words:'I was at the [quarry] when he made that crossing. I did not see him fall. People ask about the [coat] as if cloth could give them a witness.' },
  { id:'rush', label:'cut rush', conductance:.9, initial:.01, x:235,y:700, words:'I found a cut rush by the [river]. It might have come from anywhere upstream. I kept it until it dried; there is no more account than that.' },
  { id:'sluice', label:'sluice chain', conductance:.75, initial:.02, x:840,y:75, words:'The sluice chain sticks when the [river] rises. The [miller] knows it. My brother used to free it with that [rope].' },
  { id:'miller', label:'miller', conductance:.69, initial:.01, x:1020,y:65, words:'The miller needs the [sluice] open, and we need flour. He signed the [petition], though he would not speak at the [hearing].' },
  { id:'petition', label:'repair petition', conductance:.7, initial:.02, x:850,y:185, words:'We asked for timber for the [bridge] and sound stone for the [roof]. The [clerk] copied our names. A [hearing] was promised.' },
  { id:'clerk', label:'council clerk', conductance:.73, initial:.01, x:1045,y:180, words:'The clerk put my words in the [register]. He changed “dangerous” to “in need of repair.” I asked him to keep the [petition] beside his copy.' },
  { id:'register', label:'levy register', conductance:.74, initial:.01, x:1220,y:85, words:'The register counts carts by the [measure]. My [debt] is not in it, nor the days the quarry stood idle. I have only seen the page for our levy.' },
  { id:'hearing', label:'promised hearing', conductance:.65, initial:.01, x:1210,y:235, words:'They heard us after the [bell]. The [council] said the quarry oath covered stone, not timber. I asked who had measured the [boundary].' },
  { id:'seal', label:'council seal', conductance:.82, initial:.01, x:1040,y:330, words:'The seal went on the [permit] before I could carry a cart out. There is a little [wax crumb|wax] still caught in its fold.' },
  { id:'wax', label:'wax crumb', conductance:.93, initial:.01, x:1215,y:380, words:'A crumb of wax from the seal. I do not know who made it, or why that colour was chosen. That is where my knowledge stops.' },
  { id:'gate', label:'churchyard gate', conductance:.77, initial:.01, x:910,y:560, words:'The gate opens towards the [grave]. The [carpenter] set it square, but the [sexton] keeps it unlatched until dusk.' },
  { id:'sexton', label:'sexton', conductance:.69, initial:.01, x:1080,y:495, words:'The sexton gave us a spade and said nothing while we worked. He keeps the [burial book|burial] and rings the [bell]. Those are different kinds of keeping.' },
  { id:'bell', label:'evening bell', conductance:.6, initial:.01, x:1240,y:535, words:'The bell reaches the quarry before the light goes. Mother calls it his hour. The [priest] calls everyone to [vespers]. I hear both.' },
  { id:'priest', label:'parish priest', conductance:.68, initial:.01, x:960,y:685, words:'The priest says the [prayer] is for the living as well as the dead. I asked whether that included fixing the [bridge]. He said we should bring it to the council.' },
  { id:'prayer', label:'unfinished prayer', conductance:.58, initial:.01, x:1135,y:650, words:'I can say the first words of the prayer. At his name I stop. The [cantor] waits rather than finishing for me. Mother keeps saying it beside the [candle].' },
  { id:'candle', label:'mother’s candle', conductance:.67, initial:.01, x:1290,y:700, words:'Mother shields the candle with her hand. She says it is for my [brother], not for an answer. The [bowl] waits on the shelf at home.' },
  { id:'burial', label:'burial book', conductance:.71, initial:.01, x:850,y:800, words:'The burial book has his name and a day. The [sexton] let me read it. It does not say what happened at the [crossing], and I would not add what I did not see.' },
  { id:'vespers', label:'vespers', conductance:.64, initial:.01, x:1050,y:820, words:'At vespers the [cantor] holds a note until we find it together. Afterwards I go back to the [cottage]. Joining a voice is not the same as agreeing with every word.' },
  { id:'cantor', label:'parish cantor', conductance:.7, initial:.01, x:1250,y:840, words:'She learnt the tune from her mother. I only know the part we sing at [vespers]. When I ask about the older words, she points to a [torn leaf|leaf].' },
  { id:'leaf', label:'torn hymn leaf', conductance:.88, initial:.01, x:1255,y:955, words:'The corner is missing. Neither of us can read the last words. I will not tell you a whole song from a torn leaf.' },
  { id:'master', label:'old master', conductance:.76, initial:.01, x:380,y:720, words:'My master taught me to listen before swinging the [hammer]. He kept a [tally] of our work. Once he sent me home rather than risk the [scar] he carried.' },
  { id:'hammer', label:'apprentice hammer', conductance:.85, initial:.02, x:530,y:695, words:'The hammer was too heavy when I first lifted it. The [master] had me mark the stone with [chalk] before striking. Now I teach the [apprentice] that way. Sometimes we strike [flint].' },
  { id:'apprentice', label:'young apprentice', conductance:.78, initial:.01, x:695,y:750, words:'The apprentice wants to swing before looking. I make him set the [wedge] and check the [rope]. He asks why I watch his hands so closely; I show him the [scar]. At noon we share a [meal].' },
  { id:'scar', label:'split thumb scar', conductance:.64, initial:.01, x:70,y:845, words:'My thumb split when a stone turned. The [master] bound it with his cloth. That is why I stop the [apprentice] when his grip slips, not because an oath tells me to.' },
  { id:'tally', label:'apprentice tally', conductance:.72, initial:.01, x:260,y:850, words:'The tally has notches for days worked, not cartloads. The council uses its [measure]. My master said a person could be tired before a cart was full.' },
  { id:'meal', label:'shared quarry meal', conductance:.7, initial:.01, x:430,y:875, words:'We share bread at noon. The [apprentice] brings less than the others, so I break mine before anyone counts. It reminds me of my brother’s [bowl].' },
  { id:'flint', label:'struck flint', conductance:.91, initial:.01, x:665,y:950, words:'A spark came off the flint when the [hammer] struck it. I cannot tell you more about that stone. It is not a sign I know how to read.' },
];
// Drawing coordinates only: these four neighborhoods never enter activation or speech selection.
const plateNeighborhoods = [
  ['quarry','wedge','smith','slate','grit','peddler','chalk','pebble','master','hammer','apprentice','scar','tally','flint'],
  ['debt','roof','levy','measure','council','boundary','oath','mark','permit','sluice','miller','petition','clerk','register'],
  ['cottage','mother','brother','weir','grave','chair','river','bowl','coat','rope','bridge','crossing','rush','meal'],
  ['plank','carpenter','hearing','seal','wax','gate','sexton','bell','priest','prayer','candle','burial','vespers','cantor','leaf'],
];
export const ALDEN_NODES: readonly AttentionNode[] = fixtureNodes.map(node => {
  const group = plateNeighborhoods.findIndex(ids => ids.includes(node.id));
  const index = plateNeighborhoods[group]?.indexOf(node.id) ?? 0;
  return { ...node, x: 110 + (group % 2) * 720 + (index % 3) * 205, y: 55 + Math.floor(group / 2) * 510 + Math.floor(index / 3) * 90 };
});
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
  edge('smith','master',.24),edge('mother','bowl',.28,'constitutive'),
  edge('weir','sluice',.28,'instrumental'),edge('grave','gate',.24),edge('grave','sexton',.18),
  edge('council','petition',.22,'instrumental'),edge('council','clerk',.2,'instrumental'),
  edge('bowl','chair',.35,'constitutive'),edge('bowl','bell',.2),
  edge('coat','sluice',.3),edge('coat','rope',.3),edge('brother','coat',.16,'constitutive'),
  edge('rope','bridge',.4,'instrumental'),edge('rope','master',.25),
  edge('bridge','weir',.25),edge('bridge','plank',.4,'instrumental'),edge('bridge','petition',.3,'instrumental'),
  edge('plank','carpenter',.4,'instrumental'),edge('plank','clerk',.25,'instrumental'),
  edge('carpenter','bridge',.3,'instrumental'),edge('carpenter','gate',.25,'instrumental'),
  edge('crossing','quarry',.15),edge('crossing','coat',.3),edge('river','rush',.12),
  edge('sluice','river',.25,'instrumental'),edge('sluice','miller',.4,'instrumental'),edge('sluice','rope',.25),
  edge('miller','sluice',.4,'instrumental'),edge('miller','petition',.3,'instrumental'),edge('miller','hearing',.25),
  edge('petition','bridge',.3,'instrumental'),edge('petition','roof',.25,'instrumental'),edge('petition','clerk',.4,'instrumental'),edge('petition','hearing',.3,'instrumental'),
  edge('clerk','register',.4,'instrumental'),edge('clerk','petition',.3,'instrumental'),
  edge('register','measure',.35,'instrumental'),edge('register','debt',.2),
  edge('hearing','council',.3,'constitutive'),edge('hearing','boundary',.25),edge('hearing','bell',.2),
  edge('permit','seal',.18),edge('seal','permit',.3,'instrumental'),edge('seal','wax',.2),
  edge('gate','grave',.3,'constitutive'),edge('gate','carpenter',.25),edge('gate','sexton',.3),
  edge('sexton','burial',.4,'instrumental'),edge('sexton','bell',.3,'instrumental'),
  edge('bell','priest',.25),edge('bell','vespers',.35,'constitutive'),
  edge('priest','prayer',.35,'constitutive'),edge('priest','bridge',.2),
  edge('prayer','cantor',.3,'constitutive'),edge('prayer','candle',.3,'constitutive'),
  edge('candle','brother',.3,'constitutive'),edge('candle','bowl',.25,'constitutive'),
  edge('burial','sexton',.25),edge('burial','crossing',.25),
  edge('vespers','cantor',.4,'constitutive'),edge('vespers','cottage',.25,'constitutive'),
  edge('cantor','vespers',.35,'constitutive'),edge('cantor','leaf',.2),
  edge('master','hammer',.4,'instrumental'),edge('master','tally',.3),edge('master','scar',.25,'constitutive'),
  edge('hammer','master',.25,'constitutive'),edge('hammer','chalk',.15),edge('hammer','apprentice',.3,'constitutive'),edge('hammer','flint',.12),
  edge('apprentice','wedge',.3,'instrumental'),edge('apprentice','rope',.3,'instrumental'),edge('apprentice','scar',.3,'constitutive'),edge('apprentice','meal',.18),
  edge('scar','master',.3,'constitutive'),edge('scar','apprentice',.35,'constitutive'),
  edge('tally','measure',.3),edge('tally','master',.3,'constitutive'),
  edge('meal','apprentice',.3,'constitutive'),edge('meal','bowl',.25,'constitutive'),
];
export interface AttentionGraph { nodes: readonly AttentionNode[]; edges: readonly AttentionEdge[] }
export const ALDEN_GRAPH: AttentionGraph = { nodes: ALDEN_NODES, edges: ALDEN_EDGES };
/** Turns a node stays refractory after it has held the floor. */
export const REFRACTORY_TURNS = 2;
const REFRACTORY_INTAKE = .4;
export function beginAttention(graph:AttentionGraph):EncounterState {
  return { energy:Object.fromEntries(graph.nodes.map(n=>[n.id,n.initial])), turn:0 };
}
export function beginEncounter():EncounterState { return beginAttention(ALDEN_GRAPH); }
const coupling:Record<Dependency,number> = { instrumental:.58, constitutive:1, associative:.35 };
const clamp = (n:number) => Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
/**
 * Synchronous bounded flow shared by every attention graph. Two general laws:
 * touched-node sovereignty (the addressed topic holds the floor this turn) and
 * root refractory dampening (recent speakers take in less flow, so hubs cannot
 * re-capture the conversation every turn). No branches or random state.
 */
export function stepAttention(graph:AttentionGraph, state:EncounterState, touched:string):EncounterState {
  const node = graph.nodes.find(n=>n.id===touched);
  if (!node) return state;
  const refractory = new Set((state.spoken ?? []).filter(id=>id!==touched));
  let energy:Record<string,number> = {...state.energy};
  energy[touched] = clamp((energy[touched]??0) + .92*node.conductance);
  for(let step=0;step<3;step++) {
    const incoming:Record<string,number> = {};
    for(const e of graph.edges) incoming[e.to]=(incoming[e.to]??0)+(energy[e.from]??0)*e.weight*coupling[e.mode];
    energy=Object.fromEntries(graph.nodes.map(n=> {
      const retained=clamp(energy[n.id]??0)*.78;
      const intake=refractory.has(n.id)?REFRACTORY_INTAKE:1;
      const received=(incoming[n.id]??0)*.25*n.conductance*intake;
      return [n.id,clamp(retained+(1-retained)*received)];
    }));
  }
  const spoken=[touched,...(state.spoken??[]).filter(id=>id!==touched)].slice(0,REFRACTORY_TURNS);
  return {energy,turn:state.turn+1,touched,spoken};
}
export function advanceEncounter(state:EncounterState, touched:string):EncounterState {
  return stepAttention(ALDEN_GRAPH,state,touched);
}
export function horizonIn(graph:AttentionGraph, state:EncounterState):AttentionNode[] {
  const ranked=[...graph.nodes].sort((a,b)=>(state.energy[b.id]??0)-(state.energy[a.id]??0)||graph.nodes.indexOf(a)-graph.nodes.indexOf(b));
  const sovereign=state.touched?ranked.find(n=>n.id===state.touched):undefined;
  const ordered=sovereign?[sovereign,...ranked.filter(n=>n!==sovereign)]:ranked;
  return ordered.slice(0,HORIZON_SIZE);
}
export function horizonOf(state:EncounterState):AttentionNode[] { return horizonIn(ALDEN_GRAPH,state); }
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