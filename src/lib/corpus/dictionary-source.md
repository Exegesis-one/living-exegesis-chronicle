# Offline Webster dictionary

Definitions are excerpts from **Webster's Revised Unabridged Dictionary (1913)**,
Project Gutenberg eBook [29765](https://www.gutenberg.org/ebooks/29765), public domain
in the United States. Rights can differ elsewhere. Historical definitions are
lexical evidence, not endorsements or proof of fictional world events.

Machine-readable transcription: ssvivian/WebstersDictionary, revision
`e3f886c2c552996e9cce51d91609c2533c2e0c3d`:
https://raw.githubusercontent.com/ssvivian/WebstersDictionary/e3f886c2c552996e9cce51d91609c2533c2e0c3d/dictionary.json

That repository licenses its JSON/code under MIT; dictionary text derives from
the Gutenberg transcription. The bundled excerpts omit Gutenberg branding and
wrapper material. See `dictionary-license.txt` for the transcription license.

`scripts/build-dictionary.py` selects alphabetic headwords with complete short
initial definition clauses. It retains rule-classified concrete nouns and words
occurring at least twice in our anthology, with a small reviewed ambiguity list.
Categories are heuristic, not claims made by Webster. General vocabulary remains
uncategorized rather than forced into physical-object categories. Glosses retain
historical wording and support definitions, never fabricated possessions.

Rebuild from the pinned JSON using the script; no network access occurs in play.

Source JSON SHA256: `83995d75eb109cc53b22b03179366e9e2b0a51dd838ab2e0dd31f1baa90a5d40`.
Current bundle: 5,531 headwords, including 3,495 categorized concepts; approximately 499 KB of JSON.