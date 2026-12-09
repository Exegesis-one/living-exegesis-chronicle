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
