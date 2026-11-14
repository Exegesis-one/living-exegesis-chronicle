# Sparse braid prototype audit (Seed 23, 1000 ticks, 16 people)
- Knots 998 (959 contacts: 951 first meetings, 8 garbled-only), segments 395. Braid 270 KB vs ledger 327 KB: only 17% smaller.
- Test 1: 75/75 life events recalled; 32,293 citations -> 99.4% exact knot, 0.5% segment, 20 lost.
- Test 2: 988/996 multi-person knots differ in stored prior state, but only structurally (place, prior knots, partner history). No interpretive content exists to diverge.
- Test 3: handlers and sites fully recovered; transformations 0 -- the ledger has no extraction, shaping or transfer of things.
Finding: "first meeting" is not sparse early in history (371 referents in 1000 contacts). Knots need a stricter meaning; materials need transformation events before biographies are possible.

## Update: strict knots + life events (agent layer)
- Knots now: world-first signs about a referent (not per-person firsts), garbled contacts, and every wound, adopted craft and end-of-youth imprint (`w.lifeEvents`), plus births, deaths, bonds, takings.
- Seed 23, 1000 ticks, 20 people: braid 185 KB vs ledger 450 KB (59% smaller; was 17%). 541 knots, 419 segments.
- Life recall 78/78. Citations: 15,971 exact, 10,902 via segment, 540 lost (2.0%; was 0.5%). The compression was paid for in lost citations.
- Not fixed: 441 contact knots remain, because referents are mostly unique early in history. Plants/animals/materials still have no extraction or transfer events.
