#!/usr/bin/env bash
# Fetches public-domain philosophy texts (Project Gutenberg, via the GITenberg mirrors on GitHub, since gutenberg.org itself is not reachable
# from the build sandbox) and strips the Gutenberg header and licence. Output: $1 (default /tmp/philosophy), one cleaned .txt per work.
# They are read by scripts/build-reading.ts with --extra "Title|path|pub"; the reading output carries no sentence from any of them.
set -euo pipefail
out="${1:-/tmp/philosophy}"; mkdir -p "$out/repos"; cd "$out/repos"
declare -A W=( [poetics]="Aristotle-on-the-art-of-poetry_6763:6763.txt" [tao-teh-king]="The-Tao-Teh-King-or-the-Tao-and-its-Characteristics_216:216.txt" [ethics]="Ethics_3800:3800.txt" [chuang-tzu]="Chuang-Tzu-Mystic-Moralist-and-Social-Reformer_59709:59709-0.txt" [meditations]="Meditations_2680:2680.txt" [the-republic]="The-Republic_1497:1497.txt" [leviathan]="Leviathan_3207:3207.txt" )
for k in "${!W[@]}"; do r="${W[$k]%%:*}"; f="${W[$k]##*:}"; [ -d "$r" ] || git clone -q --depth 1 "https://github.com/GITenberg/$r.git"
  python3 - "$r/$f" "$out/$k.txt" <<'PY'
import re,sys
s=open(sys.argv[1],encoding='utf-8',errors='replace').read()
a=re.search(r"\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n",s); b=re.search(r"\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK",s)
open(sys.argv[2],'w').write((s[a.end():b.start()] if a and b else s).strip()+"\n")
PY
done; ls -la "$out"/*.txt
