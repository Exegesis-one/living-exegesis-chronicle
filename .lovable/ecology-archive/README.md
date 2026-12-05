# Ecology audit archive

These eight JSONL files contain the complete 88-record ecology audit archive through
cohort `ecology-cohort-002`. Each file contains whole records; concatenate them in
numeric order to recover the original archive exactly.

The reconstructed archive is 140,802,210 bytes with SHA-256
`75fc8ebcb45e3175f6e62d4bed05ceafee094110624c552477f6b47ffb052714`.

From the repository root, this command reconstructs the archive without
overwriting an existing file:

```sh
node -e "const fs=require('node:fs'),path=require('node:path');const d=path.join('.lovable','ecology-archive');const files=fs.readdirSync(d).filter(n=>/^ecology-audits-\d{3}\.jsonl$/.test(n)).sort();if(files.length!==8)throw Error('Expected eight archive parts');fs.writeFileSync(path.join('.lovable','ecology-audits.jsonl'),Buffer.concat(files.map(n=>fs.readFileSync(path.join(d,n)))),{flag:'wx'});"
```

The ecology simulator and analysis tools are not included in this archive-only
branch.
