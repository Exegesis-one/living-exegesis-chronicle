# Practices found by episodes, not by a roll (design, 2026-12-07)

Tony's example: James watches his friend Galliven, drunk, stand on a raft and push it along with a plank. It works. James goes at once to tell his friends and they gather to watch the next try.

## The unit is an episode with named people
Each attempt is one record: who tried, with what (the tool and its yields), where (site, water), the state they were in (an intoxicant taken lately, boredom, hunger, nerve), who watched, and how it came out (crossed / soaked / hurt / drowned / nothing). The measured-gain formula (`reachGain`) stops being the cause of the practice; it becomes the physics that decides a single attempt's outcome, with dice.

## Pieces and where they already exist
| piece | exists | needed |
|---|---|---|
| attempt log with outcome -1/0/+1, site, who, with | `native-encounters.ts` (kinds hunt, gather) | add kind `attempt` with a `ref` to the operation (float, drag, ride) and an outcome scale beyond three values (crossed far / short / soaked / hurt / drowned) |
| a state that makes someone try something odd | `native-intoxicant.ts` (joy / calm / vision / vigor effects, use, liking) | read: a person with a recent effect has a raised chance to try an untried operation; the state is recorded on the episode |
| an attempt whose chance of success comes from the things themselves | `reachGain` (this session) | use as the outcome physics: buoyancy of the vessel against the load, plank length, current; drunkenness lowers balance |
| observers | `noteEncounter(..., withIds)`; site co-presence | people at the site at that tick are witnesses; each witness's own record gets the episode |
| a witness turns it into a tale and tells it | `native-tales.ts` (compose, occasions, retell with fidelity loss, hearer reception by trust) | an episode becomes a tale seed with beats (tried, held, fell); the teller's occasion becomes 'news' |
| "go and watch" | not present | a heard episode with a high charge draws hearers to that site and tick window; on the next attempt they are witnesses. This is the cascade in the example |
| tellings in a person's voice | `native-hunt-testimony.ts` pattern | `attempt-testimony.ts`: lines read off the record (first time, tries before it held, who was drunk, what the watcher thought it meant) |
| uptake of the practice | `devise`, `teachAccess`, `learnSkill` | a witness may learn it from what they saw, weighted by outcome, rather than by the 0.15 visitor roll; the practice's strength is estimated from the episodes (success rate and distance), not computed |

## Two things to keep honest
1. Misattribution is the interesting part: a witness who saw a drunk man succeed does not know whether the raft or the drink did it. Record the state with the episode and let the witness's tale carry only what they saw (the drunkenness may be in the telling or not); the practice's measured success then mixes both causes, and a sober attempt later is a separate episode.
2. Failure must be possible and costly (soaked, hurt, drowned), or witnesses have nothing to be wary of. The drowning is a real death with a witness, and the cause is the attempt.

## Build order (each step default off, each reproduces the baseline when off)
1. `attempt` encounters and outcomes for float only, with intoxicant state recorded; a unit test that a sober and a drunk attempt differ only through the state.
2. Witnesses: episodes written into every co-present person's record.
3. Tale seed from an episode; tellings reach friends through the existing tale step.
4. Go-and-watch: a heard episode draws hearers to the site for the next attempt.
5. Uptake from episodes (learn by watching), replacing `reachGain` as the cause of the practice; strength estimated from the log.
6. `attempt-testimony.ts`, then compare many seeds against the measured-gain version.
