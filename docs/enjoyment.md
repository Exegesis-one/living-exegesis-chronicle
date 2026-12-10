# Enjoyment (`src/lib/native-joy.ts`, `JOY.on`, default off; needs `FILM.on`, `MIND.on`, `STALK.on`)

Nobody is given a liking. An act asks things of the body (nearness to danger, exposure, stillness, concealment, height, company), read from the ground it is done on (`affords`). How each lands depends on her inborn disposition (mobility) and her lens as the film has marked it (security, anticipation, openness, reflexivity, skepticism, credulity). Each doing feels some way (-1..1), moves her **taste** for that act (the running feel of it), and enters her film as a small `thrill` or `dread` event, so her lens is marked by what she does. She chooses among ways of hunting by what has fed her **plus** her taste.

Three things bend her, none named:
- **use**: a feel wears with use (tolerance); a worn act pulls when she has gone without it (craving). Built, **not yet measured**.
- **break**: a blow past `TRAUMA` (felt 1.5, cooldown 300 ticks) moves the lens by a step (security down, anticipation and wariness up), leaves the body more watchful (vigilance 0.6, mobility down, sensing up), and, only when the blow was to her own body (`hardship`), marks the acts she was doing against her. A loss at home moves the lens but does not teach her to dread the hunt (first version did, and made every act disliked; fixed).
- **growing**: at 350 ticks (~10 y) tastes harden (x1.3) and mobility and flexibility are moved by her own seeded draw; tastes also learn 1.5x faster from 350 to 500.

Posits (all bounded, none tuned to a result): feature-to-lens appetites (`APP`), W 0.5, LEARN 0.15, OUTCOME 0.25, TOL 0.08, CRAVE 0.5, QUAKE 0.25, TRAUMA 1.5, POLAR 1.3.

## First test (stalking acts, care + watch, 40 steps, one run per cell)
Control = film and mind on, no enjoyment.

| seed | arm | born | died before 15 | alive | share of hunts rushed |
|---|---|---|---|---|---|
| 26 | control | 391 | 36% | 20 | 35% |
| 26 | enjoyment | 506 | 36% | 32 | 56% |
| 13 | control | 656 | 40% | 37 | 43% |
| 13 | enjoyment | 679 | 39% | 40 | 67% |

- Disposition shapes taste: the correlation between a person's mobility and her taste for rushing is +0.40 to +0.48. Creeping and waiting correlate about 0 or negative with mobility (they ask stillness, which bold bodies dislike). This follows from the appetite posits, so it checks the wiring and is not a finding about people.
- Tastes sit near neutral (mean -0.1 to +0.08); almost nobody likes creeping (1 of 336 and 1 of 434 above +0.2), and 25 to 78 dislike it.
- Enjoyment moves the mix toward rushing (35% to 56%, 43% to 67%), because bold bodies like it and no one likes the stillness acts.
- Population is higher with enjoyment in both worlds (alive +12 and +3, births +115 and +23) but one run per cell; not claimed.
- **Trauma is too common**: 122 of 408 (seed 26) and 223 of 512 (seed 13) people were broken. Loss events are large in a world where a quarter of children die and deaths are all around her, so "past 1.5" is not rare. A break should be rare and personal; this needs a resilience term (from security and her history) or a threshold relative to her own past blows, not a bigger constant.
- Addiction is only the generic tolerance/craving above; no substance acts exist yet (the earlier `p.tol` deferral tolerance in film is the natural hook).
