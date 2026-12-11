#!/usr/bin/env bash
# Run a long world in chunks, each in a fresh process (memory is released between chunks), resuming from a checkpoint.
# usage: scripts/run-long.sh <seed> <total-steps> <chunk-steps> [checkpoint-path]   (set the same switches as for audit-showing.ts, e.g. EDGES=1 FAC=1 COMPACT=1 CONTACTS=8 N0=6)
# A killed run loses at most one chunk: run it again and it resumes. The last chunk prints the full audit report.
set -euo pipefail
seed=$1; total=$2; chunk=$3; ck=${4:-/tmp/long-$1.ndjson}; export CKPT=$ck CKEVERY=$chunk LIMIT=${LIMIT:-99999999} EVERY=1
done_steps=0; [ -f "$ck" ] && done_steps=$(head -1 "$ck" | grep -o '^{"meta":{"done":[0-9]*' | grep -o '[0-9]*$')
while [ "$done_steps" -lt "$total" ]; do
  next=$(( done_steps + chunk )); [ "$next" -gt "$total" ] && next=$total
  if [ "$next" -lt "$total" ]; then export STOPAT=$next; else unset STOPAT; fi
  if [ -f "$ck" ]; then RESUME=$ck bun scripts/audit-showing.ts "$seed" "$total" > "/tmp/long-$seed-$next.txt" 2>&1 || true
  else bun scripts/audit-showing.ts "$seed" "$total" > "/tmp/long-$seed-$next.txt" 2>&1 || true; fi
  grep -E "^checkpoint|^resumed" "/tmp/long-$seed-$next.txt" | tail -2
  done_steps=$(head -1 "$ck" | grep -o '^{"meta":{"done":[0-9]*' | grep -o '[0-9]*$')
done
echo "finished at step $done_steps; report in /tmp/long-$seed-$total.txt"
