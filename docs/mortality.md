# Mortality (native-mortality.ts, `MORT.on`, default off)

Before: in 25 baked worlds ~98% of deaths were old age; ~10 of ~3,900 people born died before 15. Wounds killed almost no one; hunger almost no one.

Now (switch on): children are at risk each ecology step (~1.2 years) by age (first year, 1-5, 5-15), higher when hungry, when many about her are sick, without shelter-craft, and when no parent lives at her place (halved with a parent); a body hurt by 0.15 or more in a step may take an infection that clears with rest and company or kills. Deaths go through `die()` in native-kinship.ts like any other.

Reference (Gurven and Kaplan 2007; Hill and Hurtado 1996): ~20% of infants dead in the first year, ~45% before fifteen; adult deaths mostly illness, the rest accident and violence. Rates were set from these before the run, not tuned to what the game needs.

Seed 26, 60 steps (~35k ticks), REAL foraging, MORT on: born 573; under 1y 109 (19%); under 15y 271 (47%). Deaths: age 259, fever 191, cold 73, infection 35, wounds 1. Adult deaths: age 259, infection 29 (10%). Population stayed alive (22 at the end; 51 with MORT off).

Not yet: adult accident and violence as their own causes (only wounds that infect); hunger deaths in lean seasons (the economy rarely starves anyone); women's childbirth deaths; checking more than one world.

## Watchfulness on the harsher world (WATCH, 3 worlds, 60 steps each, same code except as noted)
| seed | alive without / with | born | died under 15y | hurts |
|---|---|---|---|---|
| 26 | 13 / 22 | 530 / 513 | 50% / 40% | 1140 / 903 |
| 13 | 21 / 29 | 666 / 743 | 52% / 35% | 2229 / 2808 |
| 53 | 14 / 15 | 383 / 447 | 41% / 38% | 850 / 1543 |
Perching is the habit that works (about 70% unhurt) in every world; staying low about 40%; listening about 40%; scanning about 10%.
Caveats: (1) the childbirth fix landed between runs (no childbirth deaths in 26 and in 13 without watch; some in the others), so seeds 13 and 53 are not like for like; (2) most of the benefit to the young comes from `KIN` (0.35) and `SENTRY` (0.25), which are this engine's posits; the part that is the world's own is which habit wins and the injuries it prevents; (3) one run per cell.

## Watchfulness, identical code, five worlds, 40 steps (A: none; B: WATCH with kin and sentry posits set to 0; C: WATCH with KIN 0.35, SENTRY 0.25)
```
seed  cond  alive born kid% hurts
   13  A     10   411   50  1359
   13  B     17   599   50  1879
   13  C     32   558   36  1974
   26  A     12   379   48   879
   26  B     19   519   48   688
   26  C     22   441   42   742
   38  A      3   127   32   680
   38  B      5   193   43   649
   38  C      5   158   30   588
   48  A     32   736   50  1753
   48  B     48   848   47  1726
   48  C     42   692   40  1608
   53  A     13   263   40   651
   53  B     17   378   37  1242
   53  C     15   343   38  1203
B (world only) n=5 mean change vs A: alive +7.2, born +124.2, kid% +1.0, hurts +172; worlds better (alive): 5
C (with kin/sentry posits) n=5 mean change vs A: alive +9.2, born +55.2, kid% -6.8, hurts +159; worlds better (alive): 5
```
Reading: with only the world's own effects (B) watchfulness left more people alive and more born in all five worlds (mean +7 alive, +124 born on a baseline of ~380) and did not change the share of children dying (+1 point); injuries rose with the larger population. Adding the kin and sentry posits (C) left more alive in all five (mean +9) and cut child mortality by about 7 points, as built, with fewer extra births (+55). One run per world per condition; the engine is deterministic per world, so more runs need more worlds.

## Care habits (MORT.CARE), identical code, three worlds, 40 steps (A: none; D: care habits; E: care habits + WATCH with kin/sentry posits off)
```
seed  cond  alive born kid% hurts
   13  A     23   527   50  1836
   13  D     26   570   39  1890
   13  E     43   652   40  1943
   26  A     13   235   39   403
   26  D     20   379   37   787
   26  E     25   445   36   664
   53  A     16   442   45  1411
   53  D     10   305   35  1150
   53  E      7   176   34   465
D (care habits) n=3 mean change vs A: alive +1.3, born +16.7, kid% -7.7, hurts +59; worlds better (alive): 2
E (care + watch) n=3 mean change vs A: alive +7.7, born +23.0, kid% -8.0, hurts -193; worlds better (alive): 2
```
Children's deaths before 15 fell 7-8 points in all three worlds with care habits (no hand-set parent or sentry numbers; the carer picks huddle, carry or burrow by what has kept children alive, each possible only where the body and place allow it). Huddling is used most (about 3,400 child-steps in seed 13, 96% survived the step), then burrowing, then carrying; carers copied a working habit hundreds of times. Population counts do not follow cleanly: seed 53 ended with fewer people with care habits (10 vs 16; 7 with watch) and far fewer births (176 vs 442 with watch). Care costs the carer store (CARECOST 0.01 per child-step), a plausible drain on fertility, not yet checked. Small counts, one run per cell.

### Carer cost check (seed 53, care + watch, NOKIN, 40 steps)
| CARECOST | born | died before 15 | alive at end |
|---|---|---|---|
| 0 | 185 | 62 (34%) | 6 |
| 0.01 | 178 | 57 (33%) | 6 |

The carer's food cost is not what lowered births in seed 53: removing it changes births by 4%, well inside run-to-run noise. Both runs end at 6 people, so the earlier "fewer alive/births with care" is most likely a small-population trajectory effect (one run per cell), not a cost of care. Needs many seeds per arm to say more. `CARECOST` env override added to `scripts/audit-showing.ts`.

### Care habits, seven worlds (watch on, NOKIN; A = no care, E = care)
Share of children dead before 15 (births; alive at end). One run per cell. Seed 23 hung in both arms (killed), seeds 7 and 41 are not baked.

| seed | A | E | change |
|---|---|---|---|
| 31 | 10% (68; 1) | 5% (63; 1) | −5 |
| 13 | 49% (628; 34) | 38% (566; 34) | −11 |
| 26 | 46% (329; 18) | 35% (395; 18) | −11 |
| 53 | 37% (229; 4) | 33% (178; 6) | −4 |
| 17 | 53% (165; 1) | 36% (134; 5) | −17 |
| 38 | 37% (134; 6) | 35% (155; 6) | −2 |
| 48 | 52% (754; 38) | 39% (675; 37) | −13 |

Care lowers child mortality in 7 of 7 worlds (mean −9 points, range −2 to −17). Population does not follow: alive is equal or higher in 5 of 7, births are lower in 5 of 7, and neither pattern is large against run noise. The carer's food cost is not the cause (seed 53 cost check above).
