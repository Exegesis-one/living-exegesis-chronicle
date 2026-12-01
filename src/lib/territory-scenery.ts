import type { Territory } from './native-territory';
import { nativeConcepts, type NativeCivilization } from './native-civilization';
import { standSteps } from './territory-stand';
import { herdsOf, type HerdIn } from './territory-herd';
import { craftLineage } from './native-craft';
import { hasAccess } from './native-ecology';
import { organismExpression, organismPigment, type OrganismExpression } from './organism-expression';
import { rockExpression, type RockExpression } from './landscape-material';
// The ground between the shelters: what grows there, the stone, the animals, and what people have set up to live by. Every item is read from the record:
//   plants   each living grower's abundance on each tile (the flora the world kept), drawn by its own size and branching, coloured by its own id
//   fruit    where the world kept fruit on that tile
//   stone    bare rock where the ground is hard and steep
//   reeds    along the rivers
//   animals  the herbivores' and hunters' density at a settlement (what the ecology recorded), shaped from the creature's own traits
//   kept     what a practice the people still keep has left standing: beds where plants are tended, jars where a vessel is made, a ring of stones where a well is dug, a pen where the herd is held; more of it and better made the more hands it has passed through (native-craft.ts)
//   works    what its people actually do: a fire ring where they put things to the fire, a drying rack where they dry, a mortar where they pound, a trough where they soak, a mound where they bury, a notched post where they count by notches
// Where a thing stands inside its tile is cosmetic, fixed by the world seed and the thing's id; what stands, and how much, is the record.
export type PropKind = 'tree' | 'bush' | 'tuft' | 'reed' | 'rock' | 'fire' | 'rack' | 'mortar' | 'trough' | 'mound' | 'post' | 'beast' | 'plot' | 'jar' | 'well' | 'pen';
export interface Prop { kind: PropKind; gx: number; gz: number; s: number; col: [number, number, number]; seed: string; rock?: RockExpression; organism?: OrganismExpression; crop?: OrganismExpression; fruit?: boolean; shape?: number; /** grown plants (territory-stand.ts): years old, lean from the wind it grew in, which way the crown reaches, how many times it forked */ age?: number; heading?: number; role?: 'herb' | 'hunt'; lean?: [number, number]; crown?: [number, number]; forks?: number }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const MAX = 2200;

export function sceneryOf(w: NativeCivilization, mapW: number, t: Territory, anchors: { gx: number; gz: number; siteId?: string | undefined }[], ground: (gx: number, gz: number) => number, sea: number): Prop[] {
  const it = sceneryBuild(w, mapW, t, anchors, ground, sea); let r = it.next(); while (!r.done) r = it.next(); return r.value;
}
/** `sceneryOf` in slices, for the page's scene builder to spread across frames. Same result. */
export function* sceneryBuild(w: NativeCivilization, mapW: number, t: Territory, anchors: { gx: number; gz: number; siteId?: string | undefined }[], ground: (gx: number, gz: number) => number, sea: number): Generator<void, Prop[]> {
  const out: Prop[] = [], n = t.n, S = t.S, nodes = new Map(w.descent.radiation.nodes.map(x => [x.id, x]));
  const fineAt = (gx: number, gz: number) => Math.max(0, Math.min(n - 1, Math.round(gz))) * n + Math.max(0, Math.min(n - 1, Math.round(gx)));
  const nearBuilt = (gx: number, gz: number, r: number) => anchors.some(a => Math.hypot(a.gx - gx, a.gz - gz) < r);
  // Nothing grows in water or on the bank it is cut into: a tile is kept clear if there is water on it or within a few tiles, and if the ground there is low enough to be wet.
  const wet = new Uint8Array(n * n); for (let k = 0; k < n * n; k++) if (t.sea[k] || t.river[k] || !Number.isNaN(t.water[k]!)) wet[k] = 1;
  const near = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!wet[j * n + i]) continue; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const x = i + u, y = j + v; if (x >= 0 && y >= 0 && x < n && y < n && u * u + v * v <= 10) near[y * n + x] = 1; } }
  const dry = (gx: number, gz: number) => gx > 5 && gz > 5 && gx < n - 5 && gz < n - 5 && ground(gx, gz) > sea + 0.4 && !near[fineAt(gx, gz)];
  const flora = w.flora, x0 = Math.floor(t.x0), y0 = Math.floor(t.y0), cols = Math.ceil(t.span) + 1;
  const sites = new Map<string, { gx: number; gz: number; n: number }>(); for (const a of anchors) if (a.siteId) { const s = sites.get(a.siteId) ?? { gx: 0, gz: 0, n: 0 }; s.gx += a.gx; s.gz += a.gz; s.n++; sites.set(a.siteId, s); }
  // A site founded after the ecology was measured takes the reading of the nearest measured one.
  const nearestEco = (site: { x: number; y: number } | undefined) => { const ids = Object.keys(w.eco?.sites ?? {}); const best = site ? ids.map(id => w.sites.find(x => x.id === id)).filter(Boolean).sort((a, b) => Math.hypot(a!.x - site.x, a!.y - site.y) - Math.hypot(b!.x - site.x, b!.y - site.y))[0] : undefined; return best ? w.eco!.sites[best.id] : undefined; };
  // About each settlement: the growers its people have met there, as thick as the ecology kept the ground there (its `plants`); they are grown with the rest, not planted.
  const patches = [...sites].map(([siteId, c]) => {
    const site = w.sites.find(x => x.id === siteId), eco0 = (w.eco?.sites?.[siteId] ?? w.eco?.sites?.[site?.ecologyId ?? ''] ?? nearestEco(site)) as { plants?: number } | undefined, cover = Math.min(1, Math.max(0.15, eco0?.plants ?? 0.4));
    const present = [...nativeConcepts(w).values()].filter(cc => cc.kind === 'organism' && (cc.siteIds.includes(siteId) || (site && cc.siteIds.includes(site.ecologyId)))).map(cc => nodes.get(cc.id)).filter(nd => nd && nd.extinctAt === undefined && nd.niche === 'harvester');
    const growers = (present.length ? present : w.descent.radiation.nodes.filter(nd => nd.extinctAt === undefined && nd.niche === 'harvester' && (nd.habitat ?? 0) > 0.5).slice(0, 3)).filter((x): x is NonNullable<typeof x> => !!x);
    return { gx: c.gx / c.n, gz: c.gz / c.n, r: 105, ids: new Set(growers.map(g => g.id)), nodes: growers, ab: 0.1 + 0.04 * cover };
  });
  const dist = new Float32Array(n * n).fill(60); for (let k = 0; k < n * n; k++) if (wet[k]) dist[k] = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (i > 0) dist[k] = Math.min(dist[k]!, dist[k - 1]! + 1); if (j > 0) dist[k] = Math.min(dist[k]!, dist[k - n]! + 1); }
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { const k = j * n + i; if (i < n - 1) dist[k] = Math.min(dist[k]!, dist[k + 1]! + 1); if (j < n - 1) dist[k] = Math.min(dist[k]!, dist[k + n]! + 1); }
  if (flora || patches.length) {
    const live = Object.keys(flora?.ab??{}).filter(id => { const nd = nodes.get(id); return nd && nd.extinctAt === undefined && nd.niche==='harvester'; });
    // Dampness: how near each tile is to water (a distance felt out from every wet tile), for what seeds take and how well a plant grows.
    const ids = new Set(live); for (const pt of patches) for (const g of pt.nodes) ids.add(g.id);
    const kinds = [...ids].flatMap(id => { const nd = nodes.get(id); return nd?[{ id, size: nd.traits.size ?? 0.5, branch: nd.traits.branching ?? 0.5, reach: Math.min(1, flora?.reach[id] ?? 0.3) }]:[]; });
    // Cells about a settlement carry at least what its patch says of the growers there.
    const patchAb = (id: string, cx: number, cy: number) => { let a = 0; for (const pt of patches) if (pt.ids.has(id) && Math.hypot((cx + 0.5 - t.x0) * S - pt.gx, (cy + 0.5 - t.y0) * S - pt.gz) < pt.r) a = Math.max(a, pt.ab); return a; };
    const arr = (m: Record<string, Float32Array> | undefined, id: string, cx: number, cy: number) => (m?.[id] as unknown as Record<number, number> | undefined)?.[cy * mapW + cx] ?? 0;
    const plants = yield* standSteps({ seed: w.descent.seed, ticks: w.ticks, n, S, x0: t.x0, y0: t.y0, cols, mapW, mapH: mapW, kinds, ab: (id, cx, cy) => cx < 0 || cy < 0 || cx >= mapW || cy >= mapW ? 0 : Math.max(arr(flora?.ab, id, cx, cy), patchAb(id, cx, cy)), fruit: (id, cx, cy) => cx < 0 || cy < 0 || cx >= mapW || cy >= mapW ? 0 : arr(flora?.fruit, id, cx, cy), dry: (gx, gz) => dry(gx, gz), moist: (gx, gz) => Math.exp(-(dist[fineAt(gx, gz)] ?? 60) / 12), max: MAX });
    const kindOf = new Map(kinds.map(k => [k.id, k]));
    plants.forEach((pl, i) => {
      if (nearBuilt(pl.gx, pl.gz, 7) || out.length >= MAX) return; const k = kindOf.get(pl.kind), organism=organismExpression(w,pl.kind); if(!k || !organism) return;
      const form=organism.phenotype.s.form;
      out.push({ kind: form==='upright'||form==='climbing'?'tree':form==='tufted'?'bush':'tuft', gx: pl.gx, gz: pl.gz, s: (0.5 + 0.9 * k.size) * (0.35 + 0.65 * pl.grown), col: organismPigment(organism.phenotype), organism, seed: `${pl.kind}:g:${i}`, fruit: pl.fruit && organism.phenotype.s.fruit!=='none', shape: k.branch, age: pl.age, lean: pl.lean, crown: pl.crown, forks: pl.forks });
    });
  }
  // Stone where the ground is hard and steep; reeds along rivers.
  for (let k = 0; k < 900 && out.length < MAX + 300; k++) {
    const gx = 6 + hash(`${w.descent.seed}:r:${k}:x`) * (n - 12), gz = 6 + hash(`${w.descent.seed}:r:${k}:z`) * (n - 12), i = fineAt(gx, gz);
    if (nearBuilt(gx, gz, 6) || wet[i]) continue;
    // A river is not evidence that a reed lineage evolved here. Only retained
    // growers produce vegetation above; never add unnamed Earth plants.
    const layer=t.layers?.[t.strata?.[i]??0]??'bedrock';
    const slope=Math.hypot(ground(gx+2,gz)-ground(gx-2,gz),ground(gx,gz+2)-ground(gx,gz-2));
    if (t.cliff[i] || slope > 1.6 || (layer==='gravel' && hash(`${k}:gravel`)<.2)) {
      const rock=rockExpression(w.descent.pav,layer,Math.exp(-(dist[i]??60)/12));
      out.push({kind:'rock',gx,gz,s:layer==='gravel'?.25+hash(`${k}:s`)*.4:.7+hash(`${k}:s`)*1.2,col:rock.color,rock,seed:`rock:${k}`});
    }
  }
  // What the people of each settlement have set up, from what they do.
  for (const [siteId, c] of sites) {
    const cx = c.gx / c.n, cz = c.gz / c.n, folk = w.people.filter(p => p.siteId === siteId && p.diedAt === undefined), did = (m: string) => folk.filter(p => Object.keys(p.prep ?? {}).some(k => k.endsWith(`|${m}`))).length;
    const works: [PropKind, number][] = [['fire', did('heat')], ['rack', did('dry')], ['mortar', did('pound')], ['trough', did('leach')], ['mound', did('bury')]];
    if (w.counting?.tally?.medium === 'notches' && folk.some(p => w.counting!.tally!.holders[p.id] !== undefined)) works.push(['post', 1]);
    works.forEach(([kind, cnt], wi) => {
      for (let i = 0; i < Math.min(3, Math.ceil(cnt / 4)) && cnt > 0; i++) {
        const a = (wi * 1.25 + i * 0.7) + hash(`${siteId}:${kind}:${i}`) * 0.4, r = 14 + wi * 2.2 + i * 3;
        const gx = cx + Math.cos(a) * r, gz = cz + Math.sin(a) * r; if (dry(gx, gz)) out.push({ kind, gx, gz, s: 1, col: [150, 110, 70], seed: `${siteId}:${kind}:${i}` });
      }
    });
    // What the practices they keep have left: only where someone living still knows how, as many as the keepers and the hands it has passed through allow.
    ([['tending', 'plot'], ['vessel', 'jar'], ['well', 'well'], ['herding', 'pen']] as [string, PropKind][]).forEach(([k, kind], ki) => {
      if (!hasAccess(w, siteId, k as never)) return; const L = craftLineage(w, siteId, k), cnt = 1 + Math.min(3, Math.floor(L.keepers / 3) + Math.floor(L.hands / 2));
      for (let i = 0; i < cnt; i++) {
        // Nothing is dug or planted in water or on a bank: if the first spot is wet, turn about the settlement until a dry one turns up.
        const a0 = 3.9 + ki * 1.3 + i * 0.75 + hash(`${siteId}:${kind}:${i}:a`) * 0.3, r = 10 + ki * 2.6 + i * 3.4; let gx = 0, gz = 0, ok = false;
        for (let tr = 0; tr < 8 && !ok; tr++) { const a = a0 + tr * 0.8; gx = cx + Math.cos(a) * r; gz = cz + Math.sin(a) * r; ok = dry(gx, gz); }
        const tended=kind==='plot'?Object.entries(w.eco?.sites[siteId]?.tend??{}).filter(([id,v])=>v.e>0&&nodes.get(id)?.niche==='harvester').sort((a,b)=>b[1].e-a[1].e)[0]?.[0]:undefined;
        const crop=tended?organismExpression(w,tended):undefined;
        if (ok) out.push({ kind, gx, gz, s: 0.85 + 0.1 * Math.min(5, L.hands), col: [150, 110, 70], seed: `${siteId}:${kind}:${i}`, shape: Math.min(1, L.hands / 6),...(crop?{crop}:{}) });
      }
    });
    const site = w.sites.find(x => x.id === siteId), eco0 = (w.eco?.sites?.[siteId] ?? w.eco?.sites?.[site?.ecologyId ?? ''] ?? nearestEco(site)) as { plants?: number; herb?: number; pred?: number } | undefined;
    // Animals: the herds and packs the ecology kept at this site, drawn from creatures this world has, each moved through several years of seasons (territory-herd.ts).
    const eco = eco0;
    if (eco) {
      const beasts = w.descent.radiation.nodes.filter(nd => nd.extinctAt === undefined && nd.population>0 && nd.niche === 'ingestor' && nd.id!==w.descent.radiation.sapientId).sort((p, q) => (p.id < q.id ? -1 : 1));
      const grazers = beasts.filter(nd => (nd.traits.harvest ?? 0) >= 0.5), hunters = beasts.filter(nd => (nd.traits.harvest ?? 0) < 0.5);
      const spec: HerdIn[] = [], nh = Math.min(4, Math.round((eco.herb ?? 0) * 8)), np = Math.min(2, Math.round((eco.pred ?? 0) * 10));
      const mk = (role: 'herb' | 'hunt', pool: typeof beasts, i: number) => { const nd = pool[Math.floor(hash(`${siteId}:${role}:${i}`) * pool.length)]; if(!nd) return; const organism=organismExpression(w,nd.id);if(!organism) return;
        const a = hash(`${siteId}:b:${role}:${i}:a`) * 6.28, r = 24 + hash(`${siteId}:b:${role}:${i}:r`) * 40, coh = nd.traits.cohesion ?? 0.5;
        spec.push({ id: nd.id, role, n: role === 'herb' ? 2 + Math.round(coh * 5) : 1 + Math.round(coh * 2), cohesion: coh, size: nd.traits.size ?? 0.4, sensing: nd.traits.sensing ?? 0.3, at: [cx + Math.cos(a) * r, cz + Math.sin(a) * r], col: organismPigment(organism.phenotype) }); };
      for (let i = 0; i < nh; i++) { const pool = grazers.length ? grazers : beasts; if (pool.length) mk('herb', pool, i); }
      for (let i = 0; i < np; i++) { const pool = hunters.length ? hunters : beasts; if (pool.length) mk('hunt', pool, i); }
      const sumAb = (gx: number, gz: number) => { const cx0 = Math.floor(gx / S + t.x0), cy0 = Math.floor(gz / S + t.y0); if (cx0 < 0 || cy0 < 0 || cx0 >= mapW || cy0 >= mapW) return 0; let a = 0; for (const id of Object.keys(flora?.ab ?? {})) a += (flora!.ab[id] as unknown as Record<number, number>)[cy0 * mapW + cx0] ?? 0; return Math.min(1, a / 1.5); };
      const stems = out.filter(q => q.kind === 'tree' || q.kind === 'rock'); // a herd stands between the trees, not in them
      const folkHere = anchors.filter(q => q.siteId === siteId).map(q => ({ gx: q.gx, gz: q.gz }));
      const inBounds=(gx:number,gz:number)=>gx>6&&gz>6&&gx<n-6&&gz<n-6;
      for (const b of herdsOf({ seed: w.descent.seed, ticks: w.ticks, food: sumAb, water: (gx, gz) => Math.exp(-(dist[fineAt(gx, gz)] ?? 60) / 15), elev: ground, land: (gx, gz) => inBounds(gx,gz) && ground(gx, gz) > sea + 0.3 && !wet[fineAt(gx, gz)] && !stems.some(q => Math.hypot(q.gx - gx, q.gz - gz) < 1.4 * q.s + 1), habitable:(h,gx,gz)=>{const form=organismExpression(w,h.id)?.phenotype.s.form;return form==='swimming'||form==='drifting'?inBounds(gx,gz)&&!!wet[fineAt(gx,gz)]:inBounds(gx,gz)&&ground(gx,gz)>sea+.3&&!wet[fineAt(gx,gz)]&&!stems.some(q=>Math.hypot(q.gx-gx,q.gz-gz)<1.4*q.s+1);}, people: folkHere }, spec)) {
        const organism=organismExpression(w,b.lineageId);if(!organism) continue;
        out.push({ kind: 'beast', gx: b.gx, gz: b.gz, s: b.s, col: b.col, organism, seed: b.id, shape: b.sensing, heading: b.heading, role: b.role, age: b.calf ? 1 : 9 });
      }
    }
  }
  return out;
}

/** The kind of work a person's own record shows them doing most: what they have actually put to the fire, dried, pounded, soaked or buried (the same methods the works about a settlement are read from). */
const WORK_OF: Record<string, PropKind> = { heat: 'fire', dry: 'rack', pound: 'mortar', leach: 'trough', bury: 'mound' };
export function workOf(w: NativeCivilization, id: string): PropKind | undefined {
  const p = w.people.find(q => q.id === id); if (!p?.prep) return undefined; const tally: Record<string, number> = {};
  for (const [k, v] of Object.entries(p.prep)) { const kind = WORK_OF[k.split('|').pop() ?? '']; if (kind) tally[kind] = (tally[kind] ?? 0) + v.work; }
  return (Object.entries(tally).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0]) as PropKind | undefined;
}
