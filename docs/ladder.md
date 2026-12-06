# The ladder: rungs, pass tests, status

A rung is accepted only when a full run from the bottom reaches it with nothing carried over. Scaffolding is allowed for conditions (energy, costs, opportunities, physical limits), never for outcomes.
Pass tests borrow Turney's conditions for major transitions (arXiv 1806.07941): reproduction (asexual or sexual), fission and fusion (parts joining or splitting into new wholes), differential fitness, cooperation that aligns the parts with the whole, and heritable variation.

| Rung | Pass test (measured) | Turney condition at work | Status |
|---|---|---|---|
| Self-sustaining reaction set | Maximal RAF of more than ~20 reactions in most chemistries at the given conditions | cooperation among molecules (mutual catalysis) | built (substrate-chem.ts); sizeable RAFs from about 0.005 catalysis per pair; cleavage share has little effect (null) |
| Compartment | A set persists inside a boundary that stays with it | fission (a compartment splits) | built (substrate-gard.ts): the set persists across splits |
| Heredity | Copies carry variation and differ in fitness | heritable variation, differential fitness | partly: daughters resemble parents (0.78 vs 0.05 chance), ~2 attractors per chemistry, but only 1.06-1.09x growth gap (weak differential fitness); tree-of-life still assumes it |
| LUCA | Start of tree-of-life.ts | | assumed |
| Eukaryote | Fusion of a host and a guest into a lineage that persists (endosymbiosis); count of persistent lineages with cmp > 0.5 | fusion | reached; needs oxygen, predators, connected patches |
| Multicellular body | A lineage with mc > 0.4 and cmp > 0.4 alive at the end of an unaided run, beating its single-cell clone in an invasion test | fission without separation, cooperation of parts | partly: needs an empty niche, a diffusion limit near 0.05 and a size advantage; end-to-end best 2/12 (limit 0.05 from 1.5), costing a third of eukaryotes; limit from 3.0 keeps eukaryotes but 1/12; not robust |
| Sexual reproduction | Recombination maintained at a cost | reproduction (sexual) | built as heritable propensity: arises (~1 in 6 eukaryotes) but does not spread or pay; needs within-lineage variation (structural, deferred) |
| Nervous system, sapience, culture | People hold and pass on small causal models; infrastructure appears unlisted | cooperation aligning parts with whole | partly: causal models and imitation built, gated links never found |
