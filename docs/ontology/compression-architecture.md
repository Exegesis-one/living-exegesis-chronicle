# Compression architecture

**Status:** principle and tiers are proposed doctrine; the measured table is provisional (one seed, one run). Nothing here changes a save or a world.

## Principle

At every layer store the **generator plus its causal deltas**, derive state on demand, and keep only what the generator cannot recover. A layer reuses chunks whole, records only what is new relative to them, and has an index to find things again.

| Layer | Chunk (reused whole) | Delta (new information) | Index | Status |
| --- | --- | --- | --- | --- |
| Physical (IAS, geology, strata) | `planGeology` from seed + planetary affordance | drift time `T`, eruptions | position, epoch | implemented: terrain and strata regenerate |
| Chemistry, proto-biology | glob cascade, substrate rules | recorded transitions | descent record | implemented |
| Genome | genes with ancestry | `new@`, `dup:`, `transfer:`, `capture:` origins | gene id, family | implemented |
| Development, body | part chunks (`copyOf`, chunk keys) | mutations, grafts | part ledger | implemented |
| Individual life | worldline segments | knots incl. life events (`braid-prototype.ts`) | place, time | prototype |
| Mind | salience-coded knots + lens | budgeted, reconstructive deltas | place (loci) | designed, not built |
| Culture | practices, words | variants, borrowings | lexicon | partial |

## Two tiers of compression (do not mix)

1. **Engine compression** is lossless and invisible: any state it stores must regenerate bit-for-bit. Dictionary, delta and entropy coding live here.
2. **In-world memory** is lossy by design and is itself simulated state: a person's budget, salience and reconstruction are recorded and drive behaviour. The lens (genetic sensitivities, early dispositions, epistemology) belongs here. A deliberate memory palace is a cultural practice that must emerge; place-indexing is the default.

A lossy technique used for engine storage would change the simulation and is forbidden.

## Version pinning

Regenerating state from a generator makes saves sensitive to generator changes. Any save that omits derivable state must record the engine version that produced it and keep periodic snapshots so regeneration can be verified, not trusted. Not yet implemented.

## Measured (seed 23; `growNativeCivilization` 1000 ticks, 20 people; JSON bytes before the save worker's LZ pass)

| Item | Bytes | Time |
| --- | --- | --- |
| `buildEvolutionaryWorld` (whole descent) | 9.93 MB | 0.29 s to regenerate |
| descent `radiation` (4,498 nodes, mean ~640 B each) | 5.89 MB | |
| descent `records` | 3.32 MB | |
| native world excluding descent | 3.10 MB | 4.4 s to grow 1000 ticks |
| native `people` (stories 950 KB, posits 589 KB, known 188 KB) | 1.77 MB | |
| native `episodes` (contact ledger) | 450 KB | |
| braid projection | 185 KB | 11 ms |

Observations:
- Descent is cheap to regenerate (0.29 s) but 9.9 MB to serialise: a strong case for storing seed + engine version, not the descent.
- `radiation.records` (3.0 MB) and top-level `records` (3.3 MB) look largely duplicated, mostly ecology records (3.0 MB). Not confirmed to be identical; worth a diff.
- Within people, stories and posits are 87% of the bytes and are mostly derivable from the event record (see `addMinds`).
- Saves (`book-storage.ts`) serialise the `AmnesiacState`; I did not verify whether the native world or descent is in the saved payload.

## Open

- Verify what the save payload actually contains before changing anything.
- Done for posits: receipts now carry `expectedId` and `mismatch`; `contactDigest` + `derivePosits` (braid-prototype.ts) regenerate every stored posit state exactly (seed 23, 1000 ticks: 1,834/1,834; seed 7, 2500 ticks: 3,292/3,292, no extras). The digest is 185 KB (401 KB) against a 458 KB (1.13 MB) ledger and 589 KB (1.0 MB) of stored posits. Grounds and teacher ids are not regenerated yet. Stories and etiologies remain to do.
- Measure regeneration time for the native layer at 5k and 20k ticks.
