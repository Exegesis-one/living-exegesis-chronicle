# Societies, problem-solving, and luxury: research lab

This opt-in experiment extends the isolated [problem-solving lab](./problem-solving-lab.md).
It models three groups of individual agents competing for time, food, and
material, and asks whether learning and interaction can produce benefits beyond
survival. It does not activate or alter gameplay. Groups have no reproduction,
migration, institutions, or inherited intelligence; improvements in simulated
decisions are not evidence of evolved human intelligence.

## Run and provenance

With the project's dependencies installed:

[Command example omitted from this records-only copy.]

The report is created exclusively and will not overwrite a file. It records
the scenario, control, model version, base commit and SHA-256 hashes of the
principal source files. Seed numbers reused from prior ecology research identify
new simulations; the ecology archive is not read or replayed. The original
single-group runner and its saved pilot retain their behavior.

## Model assumptions

- Each group starts with six agents in its own region. Agents own their food,
  material, and goods; the region holds unharvested stocks. Food and material
  regenerate only into available regional capacity. Food regeneration is
  affected by the seeded authored web and pressure; material regeneration is
  region-specific. Harvesting lowers the corresponding stock, so current
  extraction can leave less for later. The web itself remains exogenous; this
  is not an evolved or action-responsive food web.
- People see a noisy shared environmental cue and their own holdings. Every
  living person commits to one action per year: forage, extract, craft, offer
  trade, contest, guard, or learn from a peer. If food is critically low, all
  policies forage. Actions have opportunity costs because they displace other
  work. Intentions are fixed before resolution; local harvests share available
  stocks proportionally and competing cross-group interactions are processed in
  a seeded order against current inventories. Previously committed actions
  still resolve if health falls to zero mid-year; death is settled at year end.
- A crafted comfort/protective good requires one material unit, 0.2 food units,
  and a crafting action. It lasts eight living owner-years, including the year
  made. While held it supplies one comfort-year per year, reduces that owner's
  hazard probability by 15%, and raises modeled standing by 0.025 per year;
  without a good standing falls by 0.01. These are explicit assumptions about
  a useful, visible good, not emergent discoveries or rewards for intelligence.
  Higher standing makes a buyer's trade offer more likely to be accepted.
  The model has no individual observers or separate market prices for goods.
- Trade requires both people to choose trade, be in different groups, satisfy
  modeled inventory/need conditions, and pass an acceptance draw. A buyer
  offers 0.4 food for 0.5 material; if the seller has under one food unit,
  the offer is 0.25 food. Both sides' holdings, terms, origin and quantities
  are recorded. These rules represent one possible bargaining asymmetry,
  not a claim that the resulting exchange is fair or realistic.
- A contested transfer is an abstract costly interaction, not a model of real
  military tactics. A target who chose guard lowers the modeled success
  probability from 0.5 to 0.25. An attempt can cost health to both parties and
  transfer at most 0.5 of the target's material, otherwise food. The target's
  loss and actor's gain are accounted separately. Disabling an interaction
  leaves its action available but unproductive, so the missed work remains a
  cost in the corresponding ablation.
- A learner estimates action returns separately for each observed cue. Updates
  follow realized food, material, goods, comfort, standing, and health changes,
  with weights `1`, `0.3`, `0.5`, `0.1`, `1`, and `1`, respectively, clipped to
  `[-2, 2]` and applied at rate `0.25`. These authored preferences are part of
  the model, not an intelligence score. Agents explore 20% of the time and
  otherwise choose the highest estimated return. A learning action can copy an
  evidence-backed estimate from a peer; copied evidence may itself include
  previous teaching. The fixed control chooses randomly from the same action
  menu. The shuffled control uses the same decision mechanism as the learner
  but applies another living agent's reward and mislabels taught action advice.
  Neither control is a proven optimal non-learning strategy.

Goods and other holdings of deceased people remain stranded and are not usable
by survivors. They are still included in conservation accounting. Goods held
by the dead do not continue to wear; survivor-only wealth, standing, and
inequality are reported separately and are null where undefined.

## Experimental design and reading the archive

The pilot contains 32 matched world cases: eight development and eight holdout
seeds, each in a harsh condition (`pressure=1`, `hazardScale=1`) and a less-lethal
condition (`pressure=0.8`, `hazardScale=0.55`). All cases use 80 years, six
people per group, and observation noise `0.35`. The harsh parameter values
correspond to the old pilot's pressure and hazard scale, but the new regional
stock model is different; the two experiments are not numerically equivalent.

Each case runs fixed, learning, and shuffled policies with all interactions
enabled, then with trade, coercion, or extraction disabled separately. The
no-extraction arm removes access to all newly gathered material; it is **not**
a pure no-depletion control because it also prevents crafting and material
trade. The world/seed is the independent matched unit; its three groups and
people are not independent samples. Comparisons provide descriptive paired
distributions for whole worlds and each group, plus between-group inequality.
They are not confidence intervals. Between-group inequality is zero when all
groups have zero of the measured outcome; this does not mean they are thriving.
`protectiveAvoidances` counts occasions where the same hazard draw would have
caused an exposure without a good but did not with one. This is a local,
same-history comparison, not a replay of a world without goods.

Per-run records include action budgets, group survival and person-years,
food and material stocks, regeneration, harvesting, consumption, craft inputs,
goods, comfort, costs, trade, contests, and survivor inequality. A stock ledger
keeps initial + regenerated = consumed + transformed + final holdings, including
stranded holdings. Goods satisfy crafted = worn + remaining. Provenance follows
resource lots through extraction and transfers and retains up to eight steps,
with an explicit truncation flag. `intergroupCraftExample` links a decision to
a crafted item containing transferred material, even if the bounded event
sample omits the original transaction. It retains the transfer and its costs,
but a single episode does not establish a causal treatment effect. Event and
decision samples are bounded; group totals are not inferred from those samples.

## Initial holdout findings

These are eight paired worlds per condition, not estimates of real societies.

- In less-lethal worlds, learning versus fixed behavior had a median **+0.333**
  survival-fraction difference, **+25.5 person-years per initial person**, and
  **+5.33 comfort-years per initial person**. Versus shuffled feedback, the
  corresponding medians were **+0.333**, **+17.83**, and **+3.53**. The fixed
  policy is a deliberately simple random-action baseline; the comparison does
  not establish that learning beats all practical fixed strategies.
- High mortality remains important: all eight harsh holdout worlds became
  extinct under all three full-interaction policies. In the less-lethal full
  treatment, zero of eight learning worlds became extinct, although two of
  their 24 groups did; eight fixed and six shuffled worlds became extinct.
- Across the eight less-lethal learning worlds with full interactions, people
  crafted 120 goods, completed 11 trades, and attempted 324 contested transfers.
  They took 31.5 food and 48.5 material units from others and incurred 42.01
  aggregate health units of modeled conflict cost. These totals have different
  denominators and longer-lived populations have more opportunities to act.
  The local same-draw comparison recorded 25 protective avoidances across
  these worlds; it does not estimate long-term survival attributable to goods.
- In paired less-lethal learning worlds, **allowing coercion versus disabling
  it** had a median survival-fraction difference of **-0.167** and **-7.56
  person-years per initial person**. This model therefore shows appropriation
  occurring without demonstrating a net social benefit. Allowing trade versus
  disabling it had a median survival difference of zero; trade was infrequent,
  so the result does not establish that exchange is unimportant.

One holdout example, seed 2201, records group 1's person 9 extracting material
in year 2. In year 19, group 0's person 3 took 0.5 units from that person;
the model recorded 0.06 health cost to the taker and 0.04 to the target. In
year 49, person 3 combined that material with 0.5 locally extracted material
and food to make a good, then received the model's comfort and standing
effects. The person's recorded craft estimate fell after the costly action.
This is a factual sequence under authored rules, not proof that exploitation
or this individual decision improved long-term welfare.

Further work should examine additional seeds, stronger practical fixed
strategies, different bargaining and harm assumptions, delayed/depleting
resource returns, and whether individually learned advantages persist without
the specified luxury/status incentives. No world-pruning or fitness threshold
is justified by this pilot.
