# Enjoyment and turning points (`src/lib/native-joy.ts`, `JOY.on`, default off; needs `FILM.on`, `MIND.on`; acts: stalking, gathering, care habits)

Nobody is given a liking. An act asks things of the body (nearness to danger, exposure, stillness, concealment, height, company, tending), read from the ground it is done on (`affords`). How each lands depends on her inborn disposition (mobility), her lens as the film has marked it (security, anticipation, openness, reflexivity, skepticism, credulity) and what she wants (the affiliation drive in `native-mind.ts`). Each doing feels some way (-1..1), moves her **taste** for the act (its running feel), and enters her film as a small `thrill` or `dread` event. She chooses among ways of hunting by what has fed her plus her taste.

## Behaviours that hold her (any act, not only substances)
- **tolerance**: the feel wears with use; an act done while strained eases the strain and feels better for it (negative reinforcement), and wears faster.
- **craving and withdrawal**: a worn act she has gone without for more than three times her own usual interval pulls at her (up to six times), and the going without adds strain. Measured against her own habit; a fixed interval (first version) counted ordinary alternation as withdrawal in half the people.
- `native-intoxicant.ts` keeps its own substances; this layer covers every other act.

## Turning events (they move the lens, they do not add to it)
Severe only: **maim** (one step drops health by 0.35 or more; there is no limb mechanic, so a severe wound stands for it) and **near-death** (health under 0.15, then recovered). Also **birth** (the one who bore it turns most; each birth turns her 0.6x the last) and **child lost**. Each moves the film by a step, moves mobility and sensing (`lean`), moves the affiliation drive (birth, child lost), sets a floor on vigilance, and for a blow to her own body marks the acts she was doing against her (conditioning). A loss at home does not (first version did, and made every act disliked). The first version also fired on any event "felt" past a threshold, which broke 30 to 44% of people; it is gone.

At 350 ticks (~10 y) tastes harden (x1.3), mobility and flexibility are moved by her own seeded draw, and tastes learn 1.5x faster until 500.

Posits (bounded, not tuned to a result): feature-to-lens appetites (`APP`), W 0.5, LEARN 0.15, OUTCOME 0.25, RELIEF 0.4, TOL 0.08, CRAVE 0.5, WITHDRAW 0.02, MAIM 0.35, NEAR 0.15, the `TURNS` table, POLAR 1.3.

## Test (stalking on, care + watch, 40 steps, one run per cell; control = film and mind on, no JOY)
| seed | arm | born | died before 15 | alive |
|---|---|---|---|---|
| 26 | control | 391 | 36% | 20 |
| 26 | JOY | 522 | 37% | 32 |
| 13 | control | 656 | 40% | 37 |
| 13 | JOY | 466 | 41% | 20 |

- Turns are now rare in the gentle world and common in the hard one: seed 26 had 7 maimed of 515 people (1.4%), seed 13 had 90 of 451 (20%), 7 near-death. Births turned 485 and 421 times.
- Within-person after a first child: share of hunts rushed fell from 0.54 to 0.50 (seed 26, 181 parents) and from 0.67 to 0.56 (seed 13, 133 parents). A real shift in the direction asked for, but modest, not "dramatic"; I did not raise it. Tastes for the care acts are high (huddling mean +0.44, 195 of 228 above +0.2).
- Withdrawal: 188 of 515 (37%) and 142 of 451 (31%) had at least one episode, which is still a lot; mean strain 0.26 and 0.43 for them against 0.15 and 0.22 for the rest.
- Population moves in opposite directions (seed 26 up, seed 13 almost halved). Suspected cause, **untested**: turns set a floor on vigilance (0.4 to 0.6), and vigilance taxes forage yield (`WATCH.COST` 0.25), so every parent and every maimed person forages 10 to 15% less. In a hard world that bites. Needs a run with the floors off before it is believed.
- Disposition shapes taste (mobility vs taste for rushing +0.45 to +0.53), which follows from the appetite posits and only checks the wiring.
