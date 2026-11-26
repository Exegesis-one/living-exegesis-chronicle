# Let towns, farms, roads and architecture emerge

Goal: worlds that can grow into something like your sample (terraced fields, worn paths, steps, distinctive buildings) without any of it being placed by rule. Each feature appears only once the people actually need it and can make it. A world that never gets farming stays a world of camps, and that is a valid result.

## What holds growth back today
- At most 48 people alive in the whole world (`POPCAP.n = 48`) and at most 9 settlements (`MAX_SITES = 9`).
- Food comes only from wild harvest, so a camp can feed 2–6 people. The farming and herding bonuses exist but are turned off (`HOLDS.on = false`).
- Built shelter is turned off (`SHELTER.on = false`), and the architecture style system isn't connected to the new world.

## How it will emerge (causal chain)
```text
practised tending/herding/channels -> food surplus at that site
surplus -> more children survive, more people can stay
crowding + surplus -> people specialise (builders, potters...)
repeated walking between places -> worn paths -> roads
paths crossing steep ground -> steps / switchbacks
tending on slopes + water -> terraced fields, ditches
builders + local rock/clay/timber + climate -> building style
```
None of these is scheduled or guaranteed; each one waits on the step before it.

## Steps
1. **Farming surplus.** Turn on the food bonuses, but only for practices a site really has done often. A site's capacity grows with its real surplus and shrinks again with blight, flood or neglect.
2. **Room to grow.** Replace the fixed 48 / 9 limits with limits based on what the land can feed. To keep the game fast, people beyond a site's "named" core are counted as a household population (numbers, ages, trades) instead of each having full speech and memory. Named residents still come from and return to those households, so family lines stay real.
3. **Shelter and building.** Turn on shelter: caves and overhangs first, built homes once someone has the craft and the material. Workshops, granaries and halls follow from actual trades and stores (using the existing parent→dependent chain).
4. **Architecture style.** Connect `architecture-styles.ts` to native settlements: material from the local rock, clay and wood; roof and wall form from rain, heat and wind; decoration from the community's own customs. Two communities on different ground will build differently.
5. **Paths and roads.** Record how often people actually travel between places. Paths wear in with use and fade without it; busy ones become roads. Steep stretches turn into steps or switchbacks.
6. **Fields.** Tended ground near a settlement turns into plots; on slopes with water these become terraces with ditches fed by the real water flow.
7. **Show it in the isometric world.** Draw roads, steps, field terraces, walls and buildings as chunky tile sprites in your sample's style, all read from the recorded history. Nothing drawn is saved as history.
8. **Longer runs.** Let the world-building run longer before the player wakes, with a progress bar, and save the compact result so loading doesn't get slower.

## Checks
- Tests: no surplus means no towns; real tending raises capacity; an unused path fades; a building's material matches the local rock and soil; the same seed always gives the same world.
- Run 20 seeds and report how many reach villages, towns or cities, plus how big and how slow each one is to load.
- Open one grown world on a phone-sized screen and check it looks right.

## Technical notes
- Old saves keep working: every new field is optional, and the household layer starts empty.
- Pinned hash fixtures may change for new worlds; I'll update them with notes explaining why.
- Rules will go in `src/lib/AGENTS.md` (the root file has no room left).
