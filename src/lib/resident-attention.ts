// A frozen reading of an actual life, not a second simulation or authored biography.
import { characterName, chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { ledgerOf, type WorldEvent } from './events';
import { kinAge } from './kinship';
import { FOODS, moodOf, type LifeEvent, type Material } from './livelihood';
import { beginAttention, horizonIn, speechParts, stepAttention, type AttentionGraph, type AttentionNode, type EncounterState } from './alden-encounter';
import { descentTopics } from './resident-descent';

export interface ResidentSource { kind: 'ledger' | 'kinship' | 'livelihood' | 'receipt'; id: string; text: string; contact: 'direct' | 'inherited' }
export interface ResidentNode extends AttentionNode { sources: readonly ResidentSource[]; basin: string; externalId?: string; tension?: boolean }
export interface ResidentGraph extends AttentionGraph { nodes: readonly ResidentNode[]; residentId: string; name: string; trade: string; context: string; tick: number; basins: { id: string; label: string; share: number }[] }
export interface ResidentTestimony { id: string; residentId: string; name: string; subject: string; quote: string; context: string; tick: number; turn: number; nodeId: string; sources: readonly ResidentSource[] }
export interface ResidentLead { id: string; residentId: string; targetId: string; targetName: string; subject: string; question: string; sourceId: string }
export interface ResidentNotebook { records: ResidentTestimony[]; leads: ResidentLead[] }
export interface ResidentSession { graph: ResidentGraph; frames: { attention: EncounterState; nodeId: string }[]; discovered: string[] }
const clean = (text: string) => text.replace(/[\[\]|]/g, '').trim();
const nameOf = (c: CharacterCard) => clean(characterName(c, 0));
const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? '';
const adverse = (e: WorldEvent) => /^(dispute|crime|raid|death|flood|blight|wreck)$/.test(e.kind) || /\b(debt|owe[sd]?|shortage|broken|lost|denied|refused)\b/i.test(e.text);
/** Wording projects existing conditions; it never supplies a new incident or symptom. */
function workConcern(c: CharacterCard): string {
  const trade = clean(tradeOf(c)).toLowerCase();
  const opening = `I work as ${/^[aeiou]/i.test(trade) ? 'an' : 'a'} ${trade}.`;
  if (!c.life) return opening;
  const life = c.life, mood = moodOf(c);
  const material = (Object.keys(life.stores) as Material[]).find(m => !FOODS.includes(m) && m !== 'goods' && (life.stores[m] ?? 0) > 0);
  const edible = FOODS.some(m => (life.stores[m] ?? 0) > 0);
  const food = mood.sustenance === 'famished'
    ? `${material ? `There is ${material} ready for work, but ` : ''}${edible ? 'I am hungry, though there is food put by.' : 'there is nothing in the pot.'}`
    : mood.sustenance === 'straitened' ? 'I have to make the meals stretch.'
    : mood.sustenance === 'abundant' ? 'For now, I can eat my fill.' : 'For now, I have enough to eat.';
  const money = life.coins !== undefined && life.coins <= 0 ? 'I have nothing to pay with.' : '';
  const strain = mood.morale === 'distressed' ? 'It is hard to keep going.' : mood.morale === 'weary' ? 'The work finds me weary.' : '';
  return [opening, food.charAt(0).toUpperCase() + food.slice(1), money, strain].filter(Boolean).join(' ');
}
function workEpisode(log: LifeEvent): string {
  const text = clean(log.text);
  if (/^(worked|bartered|traded|gathered|hunted|kept|watched|saw|found|lost|shared)\b/i.test(text)) return `I ${text.charAt(0).toLowerCase() + text.slice(1)}.`;
  if (/^was\b/i.test(text)) return `I ${text.charAt(0).toLowerCase() + text.slice(1)}.`;
  return `${text}${/[.!?]$/.test(text) ? '' : '.'}`;
}
function episodeLabel(e: WorldEvent): string {
  const domain = e.arbitration?.domain;
  const hearings: Record<string, string> = { authority: 'The authority hearing', land: 'The land hearing', water: 'The water hearing', inheritance: 'The inheritance hearing', records: 'The disputed records' };
  if (domain && hearings[domain]) return hearings[domain];
  const words = clean(e.text).split(/\s+/).slice(0, 9).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
/** Role comes from explicit IDs, then the hearing record, then the speaker's own log; otherwise they were present. */
function eventRole(e: WorldEvent, c: CharacterCard): 'actor' | 'target' | 'party' | 'arbiter' | 'lived' | 'present' {
  const a = e.arbitration;
  if (a?.arbiterId === c.id) return 'arbiter';
  if ((e.actorId ?? a?.actorId) === c.id) return 'actor';
  if (e.targetId === c.id || (a?.actorId && a.pair.includes(c.id))) return 'target';
  if (a?.pair.includes(c.id)) return 'party';
  if ((c.life?.log ?? []).some(l => clean(l.text) === clean(e.text))) return 'lived';
  return 'present';
}
/** Self-help was never a hearing: wording follows the grievance snapshot saved with the act. */
function selfHelpAccount(e: WorldEvent, c: CharacterCard, r: ReturnType<typeof eventRole>, s?: AmnesiacState): string {
  const a = e.arbitration!, actorId = e.actorId ?? a.actorId, targetId = e.targetId ?? a.pair.find(id => id !== actorId);
  const who = (id?: string) => { const p = id ? s?.characters.find(x => x.id === id) : undefined; return p ? nameOf(p) : 'the other'; };
  const mode = a.provenance?.mode;
  if (r === 'actor') {
    const t = who(targetId);
    return mode === 'displaced' ? `It was my doing, but not from any long grievance with ${t}. The burdens of the settlement had worn me thin, and I took satisfaction without waiting on any ruling.`
      : mode === 'mixed' ? `It was my doing. ${t} and I had our own real disagreement, and with the rest of the village wearing on me, I took satisfaction with my own hands without waiting on any ruling.`
      : mode === 'direct' ? `It was my doing. ${t} had crossed me past bearing, and without waiting on any ruling, I took satisfaction with my own hands.`
      : 'It was my doing, without waiting on any ruling, and mine to answer for.';
  }
  if (r === 'target') {
    const x = who(actorId);
    return mode === 'displaced' ? `Without waiting on any ruling, ${x} took satisfaction on me, though the quarrel was not of my making.`
      : mode === 'mixed' ? `We had our disagreement, but ${x} let the weight of the whole village fall on me and took satisfaction without waiting on any ruling.`
      : mode === 'direct' ? `Without waiting on any ruling, ${x} took satisfaction with their own hands over our disagreement.`
      : `${x} acted against me without waiting on any ruling.`;
  }
  return r === 'lived' ? 'I lived through it myself; no hearing was held.' : 'I was recorded among those present; no hearing was held.';
}
function episodeAccount(e: WorldEvent, c: CharacterCard, s?: AmnesiacState): string {
  const a = e.arbitration, bad = adverse(e), r = eventRole(e, c);
  const own = a?.proceedings?.filter(line => line.by === c.id).map(line => `“${clean(line.text)}”`) ?? [];
  const selfHelp = a?.outcome === 'self-help' ? selfHelpAccount(e, c, r, s) : undefined;
  const role = selfHelp ?? (r === 'arbiter' ? 'I heard the competing accounts.'
    : a && (r === 'party' || r === 'target' || r === 'actor') ? a.winnerId === c.id ? 'The hearing found in my favour.' : a.winnerId ? 'The hearing did not find in my favour.' : 'My claim was part of the hearing.'
    : r === 'actor' ? bad ? 'It was my doing, and mine to answer for.' : 'I had a hand in it.'
    : r === 'target' ? bad ? 'It was done to me.' : 'It came to me.'
    : r === 'lived' ? 'I lived through it myself.' : 'I was recorded among those present.');
  // Situated stance: only actual bonds and kin edges toward the others recorded there.
  const others = s ? s.characters.filter(p => p.id !== c.id && (e.witnesses ?? []).includes(p.id)) : [];
  const stance = others.flatMap(p => {
    const kin = c.kin?.parents?.includes(p.id) ? 'my parent' : c.kin?.children?.includes(p.id) ? 'my child' : c.kin?.spouseId === p.id ? 'my spouse' : '';
    const b = c.bonds?.[p.id];
    const feel = b === undefined ? '' : b < 0 ? 'and things are strained between us now' : b > 0 ? 'and we are on good terms now' : '';
    return kin || feel ? [`${nameOf(p)}${kin ? `, ${kin},` : ''} was there${feel ? ` ${feel}` : ''}.`] : [];
  }).slice(0, 2).join(' ');
  return [role, own.length ? `My words in that hearing were ${own.join(' ')}` : '', stance, `The record says: “${clean(e.text)}”.`].filter(Boolean).join(' ');
}

/** A guess about another person, built only from what the speaker can see of them: trade, hunger, bond, kin. Labelled as a guess, never as their testimony. */
function inferAbout(s: AmnesiacState, c: CharacterCard, p: CharacterCard, e: WorldEvent): string {
  const n = nameOf(p), trade = clean(tradeOf(p)).toLowerCase(), m = p.life ? moodOf(p) : undefined;
  const b = c.bonds?.[p.id] ?? 0, kin = c.kin?.parents?.includes(p.id) ? 'my own parent' : c.kin?.children?.includes(p.id) ? 'my own child' : c.kin?.spouseId === p.id ? 'my spouse' : '';
  const actor = e.actorId === p.id || (!e.actorId && e.text.startsWith(n)), target = e.targetId === p.id;
  const who = `${n}${trade ? `, the ${trade},` : ''}`;
  const need = m?.sustenance === 'famished' ? 'there was nothing in their pot' : m?.sustenance === 'straitened' ? 'their meals had been stretched thin' : m?.temper === 'aggrieved' ? 'they had been nursing a grudge' : m?.morale === 'distressed' || m?.morale === 'weary' ? 'they had been worn down for a while' : '';
  const motive = actor
    ? (e.kind === 'crime' ? `If you ask me, ${who} did it because ${need || (trade ? `a ${trade} sees chances the rest of us walk past` : 'the chance was there')}.` : `${who} had a hand in it, and ${need ? `I think it was because ${need}` : 'I took it as their own business'}.`)
    : target ? `It fell on ${who}${need ? `, and ${need} already` : ''}; I would guess they remember it less kindly than I do.`
    : `${who} saw it too${need ? `, though ${need}, so it may have weighed on them more` : ''}.`;
  const tie = kin ? ` ${n} is ${kin}, so I watch what they do closer than most.` : b < 0 ? ` We are not on good terms, so take my reading of them with salt.` : b > 0 ? ` I think well of ${n}, so maybe I am too kind.` : '';
  return `${motive}${tie} That is my guess, not their telling — [${n}|person-${p.id}] would put it their own way.`;
}
/** Third parties need their own citation edge: arbiter, hearing speaker, or witness of a nearby event sharing a participant. */
function thirdParties(s: AmnesiacState, e: WorldEvent, c: CharacterCard): { p: CharacterCard; why: string; source: WorldEvent }[] {
  const inEvent = new Set([c.id, ...(e.witnesses ?? [])]);
  const live = (id: string) => s.characters.find(p => p.id === id && p.diedAt === undefined && !!p.communityId);
  const out: { p: CharacterCard; why: string; source: WorldEvent }[] = [];
  const push = (id: string | undefined, why: string, source: WorldEvent) => { const p = id && !inEvent.has(id) ? live(id) : undefined; if (p && !out.some(o => o.p.id === p.id)) out.push({ p, why, source }); };
  push(e.arbitration?.arbiterId, 'heard the matter', e);
  for (const line of e.arbitration?.proceedings ?? []) push(line.by, 'spoke at the hearing', e);
  const parts = (e.witnesses ?? []).filter(id => id !== c.id);
  for (const f of ledgerOf(s)) {
    if (f.id === e.id || Math.abs(f.year - e.year) > 1 || (f.settlementId ?? e.settlementId) !== e.settlementId) continue;
    if (!(f.witnesses ?? []).some(id => parts.includes(id))) continue;
    for (const id of f.witnesses ?? []) push(id, 'was recorded in what followed', f);
  }
  return out.slice(0, 1);
}
function witnessed(s: AmnesiacState, c: CharacterCard) {
  return ledgerOf(s).filter(e => (e.witnesses ?? []).includes(c.id) && e.year <= chronicleYear(s.world?.ticks ?? 0) && (c.kin?.bornYear === undefined || e.year >= c.kin.bornYear)).sort((a,b) => Number(adverse(b))-Number(adverse(a)) || b.year-a.year || a.id.localeCompare(b.id));
}
function relations(s: AmnesiacState, c: CharacterCard) {
  const ids = new Set([...(c.kin?.parents ?? []), ...(c.kin?.children ?? []), ...(c.kin?.spouseId ? [c.kin.spouseId] : [])]);
  for (const other of s.characters) if (other.id !== c.id && c.kin?.parents?.some(id => other.kin?.parents?.includes(id))) ids.add(other.id);
  return s.characters.filter(p => p.id !== c.id && ids.has(p.id));
}
/** Rank only eligible real adults. Debt improves the first specimen's rank, never its history. */
export function selectResident(s: AmnesiacState): CharacterCard | undefined {
  return s.characters.filter(c => c.communityId && c.diedAt === undefined && kinAge(c,s) >= 18 && tradeOf(c) && witnessed(s,c).length && relations(s,c).length)
    .map(c => ({ c, score: (compileResident(s,c)?.nodes.some(n=>n.externalId) ? 100 : 0) + (witnessed(s,c).some(adverse) ? 30 : 0) + (witnessed(s,c).some(e=>/debt|owe[sd]?/i.test(e.text)) ? 10 : 0) + (/miller|smith|cartwright|churchwarden/i.test(tradeOf(c))?12:0) + Math.min(8,witnessed(s,c).length) }))
    .sort((a,b)=>b.score-a.score || a.c.id.localeCompare(b.c.id))[0]?.c;
}
export function compileResident(s: AmnesiacState, c: CharacterCard): ResidentGraph | undefined {
  if (c.diedAt !== undefined || kinAge(c,s)<18 || !c.communityId || !tradeOf(c)) return undefined;
  const seen = new Set<string>();
  // Events already in testimony or a lead toward this resident are pinned, so late leads never miss their topic.
  const pinned = new Set((s.residentNotebook?.records ?? []).filter(r => r.residentId === c.id || s.residentNotebook?.leads.some(l => l.targetId === c.id && l.sourceId === r.id)).flatMap(r => r.sources.filter(x => x.kind === 'ledger').map(x => x.id)));
  const all = witnessed(s,c).filter(e=>{if(seen.has(e.text))return false;seen.add(e.text);return true;});
  const events = [...all.slice(0,8), ...all.slice(8).filter(e => pinned.has(e.id))], kin = relations(s,c).slice(0,5);
  const receipts = (c.oralReceipts ?? []).filter(r=>r.accepted && r.tick <= (s.world?.ticks ?? 0) && r.fromId !== c.id).slice(-3);
  const nodes: ResidentNode[] = [], edges: AttentionGraph['edges'][number][] = [];
  const groups = [{ id:'work', label:clean(tradeOf(c)), score:1 + Math.max(0,3-(c.life?.food ?? 3)) + Math.max(0,3-(c.life?.morale ?? 3)) }];
  if (events[0]) groups.push({id:'history',label:adverse(events[0])?'Unsettled history':'Remembered deeds',score:events.reduce((sum,e)=>sum+(adverse(e)?2:0.3),0)});
  if (kin.length || receipts.length) groups.push({id:'kin',label:kin.length?'People close to me':'Words received',score:kin.reduce((sum,p)=>sum+1+Math.abs(c.bonds?.[p.id]??0),0)+receipts.length*.5});
  // Bounded unequal shares preserve gravity without an absolute attractor; scores still decide order.
  const ranked = [...groups].sort((a,b)=>b.score-a.score || a.id.localeCompare(b.id));
  const total = ranked.reduce((sum,g,i)=>sum+Math.sqrt(g.score)/(1+i*.35),0);
  const basins = ranked.map((g,i)=>({id:g.id,label:g.label,share:Math.sqrt(g.score)/(1+i*.35)/total}));
  const add = (id:string,label:string,words:string,basin:string,sources:ResidentSource[],tension=false,externalId?:string) => {
    const share=basins.find(b=>b.id===basin)?.share??0;
    nodes.push({id,label:clean(label),words,basin,sources,tension,...(externalId?{externalId}:{}),conductance:.72,initial:share*.35,x:0,y:0});
    if(id!==basin) { edges.push({from:basin,to:id,weight:.3,mode:'instrumental'},{from:id,to:basin,weight:.25,mode:'constitutive'}); }
  };
  const source = (kind:ResidentSource['kind'],id:string,text:string,contact:ResidentSource['contact']='direct'):ResidentSource => ({kind,id,text,contact});
  const workEntry=[...c.entries].reverse().find(e=>e.field==='Occupation');
  const workSources=[source('livelihood',`${c.id}:occupation`,tradeOf(c))];
  if(workEntry) workSources.push(source('livelihood',`${c.id}:occupation-citation`,workEntry.citation.note || workEntry.value));
  if(c.life) workSources.push(source('livelihood',`${c.id}:conditions`,`food: ${c.life.food}; coins: ${c.life.coins ?? 'unrecorded'}; morale: ${c.life.morale}; stores: ${JSON.stringify(c.life.stores)}`));
  add('work',clean(tradeOf(c)),workConcern(c), 'work',workSources,!!c.life&&c.life.food<3);
  for (const [i,log] of (c.life?.log ?? []).filter(l=>l.kind!=='tale').slice(-3).entries()) add(`work-${i}`,clean(log.text).split(/\s+/).slice(0,8).join(' '),workEpisode(log), 'work',[source('livelihood',`${c.id}:log:${log.tick}:${i}`,log.text)]);
  for (const [i,e] of events.entries()) {
    const id=`event-${i}`;
    const contacts=s.characters.filter(p=>p.id!==c.id&&p.diedAt===undefined&&p.communityId&&(e.witnesses??[]).includes(p.id)).slice(0,2);
    const extra=thirdParties(s,e,c), absent=(e.witnesses??[]).filter(id=>id!==c.id&&!contacts.some(p=>p.id===id)).flatMap(id=>s.characters.filter(p=>p.id===id&&p.diedAt!==undefined));
    const refs=contacts.map(p=>`[${nameOf(p)}|person-${p.id}]`);
    const dead=absent.length&&!contacts.length?` ${absent.map(nameOf).join(' and ')} ${absent.length===1?'has':'have'} died since; no one else recorded there is living.`:'';
    const third=extra.map(x=>` [${nameOf(x.p)}|person-${x.p.id}] ${x.why}; I would guess they know the part I missed.`).join('');
    add(id,episodeLabel(e),`${episodeAccount(e,c,s)}${dead}${contacts.length?` ${contacts.map(p=>inferAbout(s,c,p,e)).join(' ')}`:''}${third}`, 'history',[source('ledger',e.id,e.text),...extra.filter(x=>x.source.id!==e.id).map(x=>source('ledger',x.source.id,x.source.text))],adverse(e));
    for(const p of [...contacts,...extra.map(x=>x.p)]) {
      const pid=`person-${p.id}`, x=extra.find(x=>x.p.id===p.id);
      if(!nodes.some(n=>n.id===pid)) add(pid,nameOf(p),x?`${nameOf(p)} ${x.why}, after “${clean(x.source.text)}”. ${inferAbout(s,c,p,x.source)}`:inferAbout(s,c,p,e), 'history',[source('ledger',(x?.source??e).id,(x?.source??e).text)],false,p.id);
      edges.push({from:id,to:pid,weight:.4,mode:'associative'});
    }
  }
  if(events.length) add('history','Remembered history',`What stays with me: ${events.map((e,i)=>`[${episodeLabel(e)}|event-${i}]`).join('; ')}.`,'history',events.map(e=>source('ledger',e.id,e.text)),events.some(adverse));
  for(const p of kin) {
    const relationship=c.kin?.parents?.includes(p.id)?'parent':c.kin?.children?.includes(p.id)?'child':c.kin?.spouseId===p.id?'spouse':'sibling';
    const id=`kin-${p.id}`, living=p.diedAt===undefined&&!!p.communityId;
    const bond=c.bonds?.[p.id];
    add(id,nameOf(p),`${nameOf(p)} is my ${relationship}.${p.diedAt!==undefined?' They are no longer living.':bond!==undefined&&bond<0?' Things are strained between us.':''}${living?` Ask them about our family; their account need not be mine.`:''}`,'kin',[source('kinship',`${c.id}:${p.id}`,`${relationship}: ${p.id}${bond!==undefined?`; bond ${bond}`:''}`)],bond!==undefined&&bond<0,living?p.id:undefined);
  }
  for(const [i,r] of receipts.entries()) {
    const teller=s.characters.find(p=>p.id===r.fromId);
    add(`receipt-${i}`,'Words kept',`I received these words${teller?` from ${nameOf(teller)}`:''}: “${clean(r.words)}”. Keeping them does not mean I witnessed their origin.`, 'kin',[source('receipt',r.id,r.words,'inherited')],false,teller?.diedAt===undefined&&teller?.communityId?teller.id:undefined);
  }
  if(kin.length||receipts.length) add('kin','People and words',`I keep returning to ${kin.map(p=>`[${nameOf(p)}|kin-${p.id}]`).join(', ') || '[words I received|receipt-0]'}.${kin.length&&receipts.length?' I also keep [words received|receipt-0].':''}`,'kin',kin.map(p=>source('kinship',`${c.id}:${p.id}`,nameOf(p))));
  for (const [i, topic] of descentTopics(s, c).entries()) {
    const id = `native-${i}`;
    add(id, topic.label, topic.words, 'work', [source('receipt', topic.id, topic.source, 'inherited')]);
  }
  for(const a of basins) {
    const root=nodes.find(n=>n.id===a.id);
    if(root) {
      root.initial=a.share;
      if(a.id==='work') root.words+=` ${nodes.filter(n=>n.basin==='work'&&n.id!=='work').map(n=>`[${n.label}|${n.id}]`).join(' · ')}`;
      root.words+=` ${basins.filter(b=>b.id!==a.id).map(b=>`[${b.label}|${b.id}]`).join(' · ')}`;
      for(const b of basins.filter(b=>b.id!==a.id)) edges.push({from:a.id,to:b.id,weight:.18,mode:'associative'});
    }
  }
  const laidOut=nodes.map((n,i)=>({...n,x:90+(i%4)*210,y:60+Math.floor(i/4)*80}));
  return {residentId:c.id,name:nameOf(c),trade:clean(tradeOf(c)),context:s.world?.communities.find(g=>g.id===c.communityId)?.name??'The settlement',tick:s.world?.ticks??0,basins,nodes:laidOut,edges};
}
export function beginResident(graph:ResidentGraph):ResidentSession {
  const attention=beginAttention(graph), node=horizonIn(graph,attention)[0];
  if(!node) throw new Error('No resident topics');
  const session={graph,frames:[{attention,nodeId:node.id}],discovered:[]};
  return discover(session);
}
function discover(session:ResidentSession):ResidentSession {
  const node=residentNode(session);
  return {...session,discovered:[...new Set([...session.discovered,node.id,...speechParts(node.words).flatMap(p=>p.target&&session.graph.nodes.some(n=>n.id===p.target)?[p.target]:[])])]};
}
export function residentNode(session:ResidentSession):ResidentNode {
  const node=session.graph.nodes.find(n=>n.id===session.frames.at(-1)?.nodeId);
  if(!node) throw new Error('No current resident topic');
  return node;
}
export function touchResident(session:ResidentSession,id:string):ResidentSession {
  const frame=session.frames.at(-1);
  if(!frame||!session.discovered.includes(id))return session;
  return discover({...session,frames:[...session.frames,{attention:stepAttention(session.graph,frame.attention,id),nodeId:id}]});
}
export function backResident(session:ResidentSession):ResidentSession { return session.frames.length<2?session:{...session,frames:session.frames.slice(0,-1)}; }
/** Carry the question, not the first speaker's answer, into a real contact's own evidence. */
export function followResidentLead(s:AmnesiacState,lead:ResidentLead):ResidentSession|undefined {
  const c=s.characters.find(c=>c.id===lead.targetId),graph=c?compileResident(s,c):undefined;
  if(!graph)return undefined;
  const prior=s.residentNotebook?.records.find(r=>r.id===lead.sourceId);
  const focus=graph.nodes.find(n=>n.id!==n.basin&&n.sources.some(source=>source.kind==='ledger'&&prior?.sources.some(p=>p.kind==='ledger'&&p.id===source.id)))
    ?? graph.nodes.find(n=>n.externalId===lead.residentId);
  const session=beginResident(graph),frame=session.frames[0];
  if(!focus||!frame)return session;
  return discover({...session,frames:[{attention:stepAttention(graph,frame.attention,focus.id),nodeId:focus.id}]});
}
export function recordResident(s:AmnesiacState,session:ResidentSession):AmnesiacState {
  const node=residentNode(session),graph=session.graph,frame=session.frames.at(-1);
  if(!frame)return s;
  const quote=speechParts(node.words).map(p=>p.text).join(''), old=s.residentNotebook??{records:[],leads:[]};
  const id=`resident-note:${graph.residentId}:${graph.tick}:${node.id}`;
  if(old.records.some(r=>r.id===id&&r.quote===quote))return s;
  const record:ResidentTestimony={id,residentId:graph.residentId,name:graph.name,subject:node.label,quote,context:graph.context,tick:graph.tick,turn:frame.attention.turn,nodeId:node.id,sources:node.sources};
  const named=[node,...speechParts(node.words).flatMap(p=>p.target?graph.nodes.filter(n=>n.id===p.target):[])].filter(n=>n.externalId);
  const leads=named.flatMap(n=> {
    const target=s.characters.find(c=>c.id===n.externalId&&c.diedAt===undefined&&c.communityId);
    return target?[{id:`lead:${id}:${target.id}`,residentId:graph.residentId,targetId:target.id,targetName:nameOf(target),subject:node.label,question:`What do you remember about ${node.label.toLowerCase()} with ${graph.name}?`,sourceId:id}]:[];
  });
  return {...s,residentNotebook:{records:[...old.records,record],leads:[...old.leads,...leads.filter(l=>!old.leads.some(o=>o.id===l.id))]}};
}
export function residentChronicle(s:AmnesiacState,residentId?:string) {
  return (s.residentNotebook?.records??[]).filter(r=>!residentId||r.residentId===residentId).map((source,i)=>({number:i+1,source,status:'Uncorroborated testimony' as const}));
}