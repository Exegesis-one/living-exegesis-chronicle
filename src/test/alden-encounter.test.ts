import { describe, expect, it } from 'vitest';
import { ALDEN_NODES, ALDEN_EDGES, beginEncounter, advanceEncounter, horizonOf, speakerOf, speechParts } from '@/lib/alden-encounter';

describe('isolated Alden encounter',()=> {
  it('has 50–60 unique nodes and exactly five foreground slots',()=> {
    expect(ALDEN_NODES.length).toBeGreaterThanOrEqual(50);
    expect(ALDEN_NODES.length).toBeLessThanOrEqual(60);
    expect(new Set(ALDEN_NODES.map(n=>n.id)).size).toBe(ALDEN_NODES.length);
    expect(horizonOf(beginEncounter())).toHaveLength(5);
    expect(speakerOf(beginEncounter()).id).toBe('quarry');
  });
  it('resolves every clickable term and directed connection to a real fixture node',()=> {
    const ids=new Set(ALDEN_NODES.map(n=>n.id));
    for(const n of ALDEN_NODES) for(const p of speechParts(n.words)) if(p.target) expect(ids.has(p.target)).toBe(true);
    for(const e of ALDEN_EDGES) { expect(ids.has(e.from)).toBe(true);expect(ids.has(e.to)).toBe(true); }
    for(const n of ALDEN_NODES) {
      expect(Number.isFinite(n.conductance)).toBe(true);
      expect(n.conductance).toBeGreaterThan(0);expect(n.conductance).toBeLessThanOrEqual(1);
      expect(n.initial).toBeGreaterThanOrEqual(0);expect(n.initial).toBeLessThanOrEqual(1);
    }
  });
  it('allows every subject to be discovered through spoken anchors from the opening',()=> {
    const reached=new Set(['quarry']);
    const queue=['quarry'];
    while(queue.length) {
      const id=queue.shift();
      const node=ALDEN_NODES.find(n=>n.id===id);
      if(!node) continue;
      for(const part of speechParts(node.words)) if(part.target&&!reached.has(part.target)) {
        reached.add(part.target);queue.push(part.target);
      }
    }
    expect(ALDEN_NODES.filter(n=>!reached.has(n.id)).map(n=>n.id)).toEqual([]);
  });
  it('uses reproducible bounded cascades without mutating the previous encounter',()=> {
    let s=beginEncounter();const original=JSON.stringify(s);
    expect(advanceEncounter(s,'wedge')).toEqual(advanceEncounter(s,'wedge'));
    expect(JSON.stringify(s)).toBe(original);
    for(let i=0;i<1000;i++) {
      s=advanceEncounter(s,ALDEN_NODES[i%ALDEN_NODES.length]?.id??'quarry');
      expect(horizonOf(s)).toHaveLength(5);
      for(const value of Object.values(s.energy)) { expect(value).toBeGreaterThanOrEqual(0);expect(value).toBeLessThanOrEqual(1); }
    }
  });
  it('supports the six-touch excavation through actual speech anchors',()=> {
    let s=beginEncounter();
    for(const id of ['wedge','debt','cottage','mother','brother']) {
      expect(speechParts(speakerOf(s).words).some(p=>p.target===id)).toBe(true);
      s=advanceEncounter(s,id);
      expect(speakerOf(s).id).toBe(id);
    }
    expect(s.energy['chair']).toBeGreaterThan(.05);
    expect(s.energy['grave']).toBeGreaterThan(.02);
  });
  it('ends both ordinary chains without inventing a further link',()=> {
    for(const [start,end] of [['grit','peddler'],['chalk','pebble']]) {
      let s=advanceEncounter(beginEncounter(),start??'');s=advanceEncounter(s,end??'');
      expect(speakerOf(s).id).toBe(end);
      expect(speechParts(speakerOf(s).words).filter(p=>p.target)).toHaveLength(0);
      expect(ALDEN_EDGES.filter(e=>e.from===end)).toHaveLength(0);
    }
  });
  it('rejects unknown stimuli and resets to the identical opening state',()=> {
    const s=beginEncounter();expect(advanceEncounter(s,'invented')).toBe(s);
    advanceEncounter(s,'mother');expect(beginEncounter()).toEqual(s);
  });
});