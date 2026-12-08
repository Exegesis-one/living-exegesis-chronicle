#!/bin/bash
# Find the narrowest niche width (RADIATE.SIGMA) at which a world still settles inside a cap, going from wide to narrow and stopping at the first that does not.
# usage: scripts/pin-width.sh <seed> ; writes /tmp/pin_<seed>.json   env: CAP (default 400), LIMIT secs per attempt (default 900)
cd "$(dirname "$0")/.." || exit 1
seed=$1; cap=${CAP:-400}; limit=${LIMIT:-900}; best=""
for sig in 0.35 0.30 0.25 0.20 0.17; do
  out=$(CEILING=$cap SIGMA=$sig SHARP=1 timeout "$limit" bun scripts/curate-seeds.ts "$seed" 2>/dev/null | grep '^CARD ')
  if [ -z "$out" ]; then echo "seed $seed sigma $sig: did not finish in ${limit}s" >&2; break; fi
  at=$(echo "${out#CARD }" | python3 -c "import sys,json; t=json.load(sys.stdin)['tree']; print(1 if (t['plants']>=$cap or t['animals']>=$cap) else 0)")
  echo "seed $seed sigma $sig: ${out#CARD }" | cut -c1-60 >&2
  if [ "$at" = 1 ]; then echo "seed $seed sigma $sig: reached the cap" >&2; break; fi
  best="${out#CARD }"; echo "$best" > /tmp/pin_${seed}_$sig.json
done
echo "$best" > /tmp/pin_$seed.json
