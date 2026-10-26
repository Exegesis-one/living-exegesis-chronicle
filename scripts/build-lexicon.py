"""Build the full offline word web from Webster 1913 (ssvivian JSON) plus usage links from our books.

Writes public/lexicon/<letter>.json  {word: [pos, gloss, [definition links]]}
and   public/lexicon/usage.json      {bookId: {word: [neighbours]}}
Usage: python3 scripts/build-lexicon.py /tmp/lex/d.json
"""
import json, re, sys, collections, os

src = json.load(open(sys.argv[1]))
STOP = set("""a an the of to in on at by for with from as or and but nor not no is are was were be been being it its this that these those
which who whom whose what when where why how any all some each every one two other such same so than then very more most less
also into upon over under out up down off about after before see esp etc used use having has have had do does did can may
shall will would should could being thing things act state quality kind sort form part manner way like he she they them his her their
we our you your i me my him us also called especially pl adj adv n v t""".split())

def clean(t):
  t = re.sub(r'\[[^\]]*\]', '', t); t = re.sub(r'\([^)]*\)', '', t)
  t = re.sub(r'\s+', ' ', t).strip()
  return t

def short(t, n=110):
  t = clean(t)
  t = re.split(r'(?<=[a-z])[.;](?:\s|$)', t)[0]
  if len(t) > n: t = t[:n].rsplit(' ', 1)[0]
  return t.rstrip(',:; ')

entries = {}
for e in src:
  w = e.get('word', '')
  if not re.fullmatch(r"[A-Za-z][a-z]+", w): continue
  w = w.lower()
  defs = [d for d in e.get('definitions', []) if d and not d.startswith('"')]
  if not defs: continue
  g = short(defs[0])
  if len(g) < 4 or g.lower().startswith(('see ', 'same as', 'obs')): continue
  if w in entries:
    entries[w]['body'] += ' ' + ' '.join(defs[:2]); continue
  entries[w] = {'pos': (e.get('pos') or '').split(' ')[0][:6], 'gloss': g, 'body': ' '.join(defs[:3])}

def lemma(x):
  if x in entries: return x
  for a, b in (('ies', 'y'), ('es', ''), ('s', ''), ('ed', ''), ('ed', 'e'), ('ing', ''), ('ing', 'e')):
    if x.endswith(a) and x[:-len(a)] + b in entries: return x[:-len(a)] + b
  return None

out = collections.defaultdict(dict)
for w, e in entries.items():
  links = []
  for tok in re.findall(r'[a-z]+', clean(e['body']).lower()):
    if tok in STOP or len(tok) < 3: continue
    l = lemma(tok)
    if l and l != w and l not in links: links.append(l)
    if len(links) >= 6: break
  out[w[0]][w] = [e['pos'], e['gloss'], links]

os.makedirs('public/lexicon', exist_ok=True)
total = 0
for k, v in out.items():
  json.dump(v, open(f'public/lexicon/{k}.json', 'w'), separators=(',', ':'), ensure_ascii=False); total += len(v)

books = json.load(open('src/lib/corpus/books.json'))
usage = {}
for b in books:
  co = collections.defaultdict(collections.Counter)
  for p in b['paragraphs']:
    text = p if isinstance(p, str) else p.get('text', '')
    for s in re.split(r'[.!?;]', text.lower()):
      ws = sorted({l for t in re.findall(r'[a-z]+', s) if t not in STOP and len(t) > 2 and (l := lemma(t))})
      if len(ws) > 30: continue
      for a in ws:
        for c in ws:
          if a != c: co[a][c] += 1
  usage[b['id']] = {w: [n for n, k in c.most_common(5) if k >= 1] for w, c in co.items() if sum(c.values()) >= 3}
json.dump(usage, open('public/lexicon/usage.json', 'w'), separators=(',', ':'))
print('headwords', total, 'books', {k: len(v) for k, v in usage.items()})
