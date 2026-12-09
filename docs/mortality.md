# Mortality (native-mortality.ts, `MORT.on`, default off)

Before: in 25 baked worlds ~98% of deaths were old age; ~10 of ~3,900 people born died before 15. Wounds killed almost no one; hunger almost no one.

Now (switch on): children are at risk each ecology step (~1.2 years) by age (first year, 1-5, 5-15), higher when hungry, when many about her are sick, without shelter-craft, and when no parent lives at her place (halved with a parent); a body hurt by 0.15 or more in a step may take an infection that clears with rest and company or kills. Deaths go through `die()` in native-kinship.ts like any other.

Reference (Gurven and Kaplan 2007; Hill and Hurtado 1996): ~20% of infants dead in the first year, ~45% before fifteen; adult deaths mostly illness, the rest accident and violence. Rates were set from these before the run, not tuned to what the game needs.

Seed 26, 60 steps (~35k ticks), REAL foraging, MORT on: born 573; under 1y 109 (19%); under 15y 271 (47%). Deaths: age 259, fever 191, cold 73, infection 35, wounds 1. Adult deaths: age 259, infection 29 (10%). Population stayed alive (22 at the end; 51 with MORT off).

Not yet: adult accident and violence as their own causes (only wounds that infect); hunger deaths in lean seasons (the economy rarely starves anyone); women's childbirth deaths; checking more than one world.
