"""Build-time enrichment of the word web (never run in the browser).

1. Reads the Webster letters and per-book usage already in public/lexicon/.
2. Runs the dictionary over every book sentence: each content word is linked to the words
   it co-occurs with (strong) and to the definition words of its neighbours (weak).
3. Runs the enriched vocabulary over itself several passes, each in a different seeded order,
   updating in place so words get cross-referenced through different contexts.
Usage links are weighted above dictionary links.
Writes public/lexicon/web.json  {word: [[neighbour, weight 1..99], ...]}
Usage: python3 scripts/enrich-lexicon.py
"""
import json, re, random, collections, glob, os

USAGE_W, DEF_W, PASSES, KEEP = 1.0, 0.35, 4, 10
letters = {}
for f in glob.glob('public/lexicon/[a-z].json'):
  letters.update(json.load(open(f)))
usage = json.load(open('public/lexicon/usage.json'))
books = json.load(open('src/lib/corpus/books.json'))
STOP = set("""a an the of to in on at by for with from as or and but nor not no is are was were be been being it its this that these those
which who whom whose what when where why how any all some each every one two other such same so than then very more most less
also into upon over under out up down off about after before see esp etc used use having has have had do does did can may
shall will would should could thing things act state quality kind sort form part manner way like he she they them his her their
we our you your i me my him us called especially said say says made make upon unto thee thou thy there yet now still much doth hath unto shall time place man men good great little many first even well only own""".split())

def lemma(x):
  if x in letters: return x
  for a, b in (('ies', 'y'), ('es', ''), ('s', ''), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e')):
    if x.endswith(a) and x[:-len(a)] + b in letters: return x[:-len(a)] + b
  return None

web = collections.defaultdict(collections.Counter)
for b in books:
  for p in b['paragraphs']:
    text = p if isinstance(p, str) else p.get('text', '')
    for s in re.split(r'[.!?;]', text.lower()):
      ws = sorted({l for t in re.findall(r'[a-z]+', s) if t not in STOP and len(t) > 2 and (l := lemma(t)) and l not in STOP})
      if len(ws) < 2 or len(ws) > 30: continue
      for a in ws:
        for c in ws:
          if a == c: continue
          web[a][c] += USAGE_W
          for d in letters[c][2][:3]:
            if d != a and d not in STOP: web[a][d] += DEF_W * 0.5
for book in usage.values():
  for w, ns in book.items():
    for i, n in enumerate(ns): web[w][n] += USAGE_W * (1 - i * 0.1)
for w, row in letters.items():
  if w in web:
    for i, n in enumerate(row[2]): web[w][n] += DEF_W * (1 - i * 0.1)

freq = collections.Counter()
for c in web.values(): freq.update(c)
import math
def top(c): return collections.Counter({n: v / freq[n] ** 0.3 for n, v in c.items() if v >= 1.5}).most_common(KEEP)
cur = {w: dict(top(c)) for w, c in web.items()}
rng = random.Random(1913)
for p in range(PASSES):
  order = list(cur); rng.shuffle(order)
  for w in order:
    acc = collections.Counter(cur[w])
    for n, wt in list(cur[w].items())[:6]:
      for m, wt2 in list(cur.get(n, {}).items())[:6]:
        if m != w: acc[m] += 0.25 * wt * wt2 / (1 + wt2)
    cur[w] = dict(acc.most_common(KEEP))  # in place: later words see this pass's update
  print('pass', p + 1, 'words', len(cur))

out = {}
for w, ns in cur.items():
  if not ns: continue
  hi = max(ns.values())
  out[w] = [[n, max(1, round(99 * v / hi))] for n, v in sorted(ns.items(), key=lambda x: (-x[1], x[0]))]
json.dump(out, open('public/lexicon/web.json', 'w'), separators=(',', ':'))
print('web words', len(out), 'bytes', os.path.getsize('public/lexicon/web.json'))
