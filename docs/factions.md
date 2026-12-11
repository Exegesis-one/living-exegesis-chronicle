# Lasting factions (`FAC.on`, `src/lib/native-factions.ts`; needs `EDGE.on`; audit `EDGES=1 FAC=1`)

Request: factions larger, five of over 100 each.

**Constraint found first.** A faction of 100 alive at once needs ~500 alive. The world holds 20-65 (`CAP.scale` 40 ends at 8 alive: capacity is not the limit). Births come from one pairwise encounter per tick (`kinStep` is called once per conversation receipt, native-civilization.ts), so the birth rate does not grow with the population. About 430-530 are born in a whole run, so five factions of 100 cannot be reached even cumulatively without people belonging to several. Hence: lasting factions now, counted two ways (alive now, ever belonged); population scale-up as a separate step.

**Mechanisms (nothing assigned).**
- *Founding*: a sanction coalition (native-edges.ts) founds a faction round its best-regarded member, or swells the leader's own (Boehm 1999; Wolf 1966).
- *Joining*: an unsided adult joins the faction whose members at her place she holds in best regard, weighted up with size (bandwagon, Henrich & Gil-White 2001).
- *Descent*: a child takes a parent's side with prob .85 (Barth 1969).
- *Switching*: rarely, toward the faction held in better regard than one's own (+.15).
- *Fission*: a faction of 10+ alive in which >= 3 hold the leader in less regard than the rest of the faction break away under the one they hold highest (Kopytoff 1987; Bailey 1969).
- *Amalgamation*: factions whose leaders hold each other in regard > .3 merge, smaller into larger (Carneiro 1970).

**First results** (seeds 26 / 13, one run each, 40 steps):

| | founded | splits | merges | standing at end | ever >= 100 | ever >= 50 | sided alive |
|---|---|---|---|---|---|---|---|
| 26 | 20 | 12 | 16 | 4 | 1 (109) | 2 | 17/23 |
| 13 | 26 | 23 | 23 | 3 | 1 (161) | 2 | 17/25 |

Without fission (first pass): 8 founded / 3 standing (26), 3 / 1 (13: one faction of 194 ever, 17 alive). Fission makes churn (many splits and merges) and keeps 3-4 standing; the largest are 109-161 ever, 5-12 alive; the others 55-86 ever. Factions span 4-7 sites. Dead-end factions of under 12 remain. Not 5 x 100.

## Contacts scale with population (`SCALE.on`, `CONTACTS=<max> N0=<n>` in the audit)

One contact a tick means that each person is met less often as the place fills (contact rate 1/N per tick) while ageing and mortality run per tick, so births stay flat and the world plateaus at 20-65. `SCALE` (native-civilization.ts, default off): each tick holds `round(alive / N0)` contacts, at most `MAX` (the cost guard); the clock, ageing and ecology still run once per tick; contact ids and the actor rotation take a sub-index, and with the switch off the run is unchanged (sub 0, one contact).

Seed 26, `EDGES=1 FAC=1 CAPSCALE=40`, 40 steps, one run each:
- `N0=24, MAX=6`: no effect (needs 36+ alive to start; the world never got there): alive 10, born 342.
- `N0=6, MAX=8`: **alive 119 on 5 sites** (before: 20-65), born 380, 11 minutes and about 2.4 GB at its peak (the earlier runs took ~4 minutes). Factions standing 6: 188 ever / 46 alive, 42 / 18, 21 / 1, 17 / 15, then two under 15. 80 of 119 alive are sided.

So the population can be grown, and factions grow with it (the largest alive faction went from 5-12 to 46), but five of 100 alive needs ~500 alive, about 4x this, at a cost that already approaches the limit (the same flat memory that hangs seed 23). Next: where the memory goes (episodes, stories, posits per contact) before raising `MAX`; then a longer run to see whether population keeps growing toward capacity; one run, one seed, no claim of stability.
