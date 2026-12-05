# Cultural research records

This directory preserves synthetic simulation results and research reports.
It does not contain the new simulation or audit source code. The reports are
descriptive analyses of matched experimental arms, not causal findings.

Start with `reports/cultural-episode-timing.md` and
`reports/cultural-integration-lifecycles.md`. The `audits` directory contains
the versioned summaries, verification records, and compressed diagnostic
chunks used by the recent audits. The `datasets` directory contains smaller
research result files. Report copies omit fenced command examples, marked
where omitted; the findings and tables are retained.

The larger original result files are in `archives` as numbered gzip parts.
Each part is independently compressed; decompress the parts in manifest order
and concatenate their uncompressed bytes to reconstruct the original file.
`manifest.json` identifies every original file, its byte count and SHA-256,
and each part's size and SHA-256. A JSONL line may span a part boundary.

The latest holdout contains 1,600 runs across eight matched arms and 200
seeds. The original holdout SHA-256 is
`ea986ddaf268034af797a7e2d0b088a47b1120b1cedef13720e1693befc41e60`.
Do not treat matching arms, multiple episodes per actor, or multiple copies
of an observation as independent replications.
