<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## EXEGESIS architecture
- Before new domains, distinguish projection/accumulation and navigation/mutation; lenses may read history, never fabricate it. Keep argument checking and intra-call composition as exceptions; verify uniqueness claims.
- Subdirectories have their own `AGENTS.md`; read it before changing files there.
- Games run and save locally in browser-safe TypeScript; no AI, server game logic or credit usage.
- Immutable source addresses/citations ground revelations; passage/ledger caches invalidate by array identity.
- Cultural apparatus, Scholar speech and refugia project real holdings; encounters never invent suppression, history or authority. See `src/lib/AGENTS.md`.
- Visuals use `src/styles.css` four-ink tokens; location art/maps are procedural SVG, not generated images.
- `/amnesiac` uses pure dice-and-citation drafts; interpretations keep citations, uncited stat baselines yield to the latest inscription.
- `/alden` is frozen; shared `stepAttention` serves `/resident` history projections too. Optional `residentNotebook` saves testimony/leads outside the ledger. `/weir`: fixed marks, no ghosts.
- Cards show interpretations and compact folios. `portrait.ts` renders full-body cue-word figures with saved player overrides; name sketches use recognized cues.
- `naming.ts` and `name-banks.ts` share offline vocabulary and discovery-index dialects; skills exist only as inscribed entries.
- `settlement-naming.ts` snapshots conservative local ground and earned apparatus/counterform naming layers; names never drift with map expansion, and legacy repair targets exact generated placeholders while preserving their old labels and all historical records.
- `counterform-speech.ts` projects held local grief forms into age-shaped speech, with actual witness and timed receipt edges gating remembered/reported reasons; visits and glosses share node IDs with Compendium archaeology, never saving speech as history.
- Offline atlas logic lives in pure `src/lib/atlas.ts`; composite illustrations follow inscribed descriptions, existing coordinates never move, and interior details use a convex survey border and explicit terrain analogues rather than external maps.
- Atlas growth uses visible active-time transitions, never wall-clock catchup or inscriptions; preserve pending readings and saved coordinates. New openings form a broad triangle; residents retain seeded dice/citation provenance.
- Construction advances on active ticks with seeded citations, preserving pending readings. `rebirth.ts` explicitly archives deaths and carries deepest-reading fragments; incapacitation from a non-lethal wound is not death, but `mortality.ts`'s environment-driven vitality now is -- see below. Cross-community semantic conflicts are snapshotted in the ledger.
- The World opens with atlas and character/conversation; debate, Chronicle, People and Natural History have tabs, never Desk. Reading banks active time; barter/recruit move goods only on acceptance. Combat has a folio; people use PersonPicker.
- New books start via `beginAmnesiac` (three cited places + pending protagonist awakening); saved phase keys stay development/exploration/resolution while players see Read/Interpret/Record.
- Disputes, NPC bonds/recollections and neighbour settlements live in pure `src/lib/dispute.ts`; a dispute has at most two NPC speakers in four fixed turns, and the world pauses while its folio is open so rulings apply once to a stable scene.
- Each land caps its buildings (`LAND_BUILDING_CAP` × lands); when full, `foundFrontier` sends the most aggrieved/frontier-trade resident beyond the convex border as a new founder place, so the survey grows outward without moving old coordinates.
- Councils loop in pure `src/lib/council.ts` (weighted grounds) until rule/adjourn; open books auto-resume so reloads never lose play.
- Visits/councils share speech-act parsing; offers, evidence and attitudes save with context so topic words never override intent or silently change inventory/authority.
- Accepted barter is recorded in resident memory; action grounding resolves items before bargaining, so speech never invents transfers.
- Speech lives in the conversation archive, never the ledger; the ledger fence keeps it out of evidence while keeping real transactions/rulings.
- `followups.ts`/`settlement-inquiries.ts` derive continuations and leads from pending moves, evidence pointers and the fenced ledger; leads pre-fill a question, never invent quests.
- Settlement growth is causal: finished buildings spawn dependents from `DEPENDENTS` (e.g. chapel → rectory), placed beside their parent; roads (spanning tree) and ground cover are derived at render time and never saved.

- Deep ecology shares `living-natural-history.ts` across surveys, surroundings and resource niches; opening region anchors seed bounded biological prehistory, all species ancestry is retained, and human institutions branch only through resource/social prerequisites so infill never rewrites origins.
- `schemas.ts` closes broken warrants as labelled hearsay through four value-weighted grammars; imports use real local entities only, never history or quoted conversation.
- `attentional-learning.ts` saves bounded private/received conjectures and parent pointers from local and pre-game episodes through temperament-chosen 5W1H lenses; never ledger facts.
- Drive pressure lives in pure `src/lib/drive-pressure.ts`, read from existing needs/mood/grievance/kinship/capacities with no saved state; evolution rolls its cheap dice before reading pressure so ticks stay fast. Critical-tier force can now kill (`mortality.ts`), but only a victim already run down close to zero vitality by real hunger/age/chronic pressure/hazard -- the violence is the trigger, the accumulated weakness is the cause -- and such a death is witnessed only by the attacker, left as a real unsolved question (see `mortality.ts` below) rather than resolved on the spot.
- Emergent mortality lives in pure `src/lib/mortality.ts`: every living resident's vitality (0..100, saved on `life.vitality`) falls each active tick from real hunger, age past 55, chronic drive-pressure and any recent regional hazard (events.ts's terrain-weighted blight/flood/wreck), and recovers on its own when none of those hold; crossing zero sets `diedAt` exactly as `rebirth.ts`'s player-only `endLife` does, just reached by the environment. Ground truth (`CharacterCard.deathCause`) is kept apart from what the community concludes (`deathDetermination`): a natural death is plainly witnessed, an unwitnessed violent one is closed either by a constable+jail at the same rate petty crime already is in `evolution.ts`, or by folk etiology scoped to the dead person's own trade/body/grievances/heritage (the same four operators `world-facts.ts`'s `folkReason` uses for other unexplained events). `world-facts.ts`'s `explainEvent` consults `deathDetermination` for any `kind: 'death'` event with a resolvable `targetId` before falling back to generic folk reasoning.
- Rapport secrets live in pure `rapport-gated-secrets.ts`, derived from the fenced ledger (own pressure deeds first, grave ones need higher trust); confessions never write to the ledger.
- `attending.ts` saves only Scholar investigations in `s.attending`; `settlement-inquiries.ts` derives evidence-grounded Field Notes leads.
- `semiosis.ts` derives myths/identity; `pass2-generation-tick.ts` warms claims on active cadence, reading living warrants from deaths, never saving claims.
- `compendium.ts` projects resident-known experience/beliefs; optional `compendiumReadings` retains actual Scholar observations outside history for same-referent disagreements and Field Notes.
- Awakening promotes a born adult with recorded parents when available, retaining birth inheritance/history but removing autonomous residency; drafts use their body and local upbringing, never inventing a second birth. Kinship recognition follows real parent edges.
- Typed units share `world.knowledge` and sparse horizons. Transmission braids retain parents; `oral-performance.ts` executes grounded gatherings and `oral-mnemonics.ts` protects sound, not reasons. Optional receipt reinforcement preserves old saves; no speech becomes history or authority.
- `residue.ts` derives taint/salvage and grievance epithets at read time, never saved, so old books load.
- `sellarsian.ts` derives posits from ledger deeds via `situate()` (provisional intake; clashes add drag that slows gear cells); only optional `woven` ids save. Interact opens `PersonWiki.tsx`, never a text box.
- The gear substrate (`atomic-grid.ts`) is seeded from real buildings on demand and never saved; strong resident convictions lock gears, so the canvas reflects the world without becoming a second source of truth.
- `atomic.ts` steps synchronous couplings; `atomic-culture.ts` saves active exposure/history, and `depth-engine.ts` derives depth from pressure integrals, not age. Custom origins/indices stay fixed; mutations never fabricate deeds.
- `unique-names.ts` repairs names at growth/load, retaining identities and lineages.

- One ordered IndexedDB worker saves compact books; localStorage holds a pointer after durable legacy migration. `/wiki` shares live snapshots and resident previews, never external definitions.
- `perception.ts` derives observer-only morphology from upbringing, conditions, trade, disposition and pressure; physical lineages and history never change.
- `architecture-styles.ts` derives building grammar from atoms/materials/makers/pressure; `connected-geography.ts` derives bounded priority-flood drainage, Strahler orders and least-cost roads without relocating saved places.
- `composed-trades.ts` builds trades from lineages in reach × regime-afforded operations, with agent/process nouns drawn from the real source corpus (onset manner matching the regime's acoustic signature) rather than a hand-typed list; names recover work via `parseComposedTrade`, so saves need no catalogue entry. Each trade also carries its own real source-line citation (book/paragraph/sentence + quoted text), computed once at creation and saved on the Occupation entry via `composedTradeCitation`, so a composed trade's name is always backed by an openable real line — this is saved directly and never re-derived on load. Fluid and viscous share one manner, so a name can recover as either (harmless: both share one `COMPOSED_FIT` in niche.ts and one tool/place table); rare incidental word-pair ties (e.g. "lock"/"locke") can do the same for regime/kit/building recovered from a bare name, never for the saved citation.
