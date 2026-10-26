"""Curated Britannica 1911 subset: general-subject articles (no people or real places), first sentences only.
Usage: python3 scripts/build-encyclopedia.py /tmp/lex/eb  ->  public/lexicon/britannica.json {topic: [text, sliceId]}
"""
import json, os, re, sys, glob

lex = {}
for f in glob.glob('public/lexicon/[a-z].json'): lex.update(json.load(open(f)))
usage = json.load(open('public/lexicon/usage.json'))
attested = set(w for b in usage.values() for w in b)
PLACE = re.compile(r'^(?:an? |the )?(?:\w+ )?(?:town|city|river|county|village|province|seaport|port|island|department|district|kingdom|state|mountain|lake|parish|borough|market town|capital|region|family|dukes?|name of)\b', re.I)
out = {}
for path in sorted(glob.glob(os.path.join(sys.argv[1], '*.txt'))):
  sid = os.path.basename(path)[:-4]
  text = open(path, encoding='utf-8', errors='ignore').read()
  text = text.split('*** END OF')[0]
  for m in re.finditer(r'\n\n([A-Z][A-Z\-]{2,})((?:,| \(| |\.)[^\n]*(?:\n[^\n]+){0,12})', text):
    title, body = m.group(1).lower().replace('-', ''), m.group(2)
    if title in out or title not in lex or len(title) < 3: continue
    if title not in attested and len(out) > 4000: continue
    if re.match(r'^,\s*[A-Z]', body) or re.match(r'^\s*\(\d', body): continue  # biography
    b = re.sub(r'\([^)]*\)', '', body); b = re.sub(r'_|\[[^\]]*\]', '', b); b = re.sub(r'\s+', ' ', b).strip(' ,.')
    if PLACE.match(b) or len(b) < 40: continue
    s = re.split(r'(?<=[a-z]{2})\. (?=[A-Z])', b)
    t = (title.capitalize() + ', ' + s[0] + '.' + ((' ' + s[1] + '.') if len(s) > 1 and len(s[0]) < 160 else ''))
    t = re.sub(r'\s+([,.;])', r'\1', t)
    if len(t) > 340: t = t[:340].rsplit(' ', 1)[0] + '…'
    out[title] = [t, sid]
json.dump(out, open('public/lexicon/britannica.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), [out.get(k, ['-'])[0][:120] for k in ('horse', 'salt', 'basket', 'flower', 'star', 'iron')])
