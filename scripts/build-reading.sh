#!/usr/bin/env bash
# Rebuild src/lib/corpus/reading.json. PD texts: NLTK's Gutenberg sample (GITHUB raw nltk_data gh-pages/packages/corpora/gutenberg.zip) unzipped to $PD;
# the private manuscript is read from $MANUSCRIPT and never copied. Usage: PD=/tmp/pd/gutenberg MANUSCRIPT=/path/book.txt scripts/build-reading.sh
set -e; ARGS=()
for f in "Moby-Dick (full)|melville-moby_dick" "Songs and poems of Blake|blake-poems" "The Bible (King James)|bible-kjv" "Emma|austen-emma" "Persuasion|austen-persuasion" "Sense and Sensibility|austen-sense" "Alice in Wonderland|carroll-alice" "The Ball and the Cross|chesterton-ball" "Father Brown|chesterton-brown" "The Man Who Was Thursday|chesterton-thursday" "Paradise Lost|milton-paradise" "Julius Caesar|shakespeare-caesar" "Hamlet|shakespeare-hamlet" "Macbeth|shakespeare-macbeth" "Leaves of Grass|whitman-leaves" "The Parent's Assistant|edgeworth-parents" "Stories to Tell to Children|bryant-stories" "Buster Brown|burgess-busterbrown"; do ARGS+=(--extra "${f%%|*}|$PD/${f##*|}.txt|pub"); done
[ -n "$MANUSCRIPT" ] && ARGS+=(--extra "Rúmavai|$MANUSCRIPT")
bun scripts/build-reading.ts --skip 2,3,4 "${ARGS[@]}"
