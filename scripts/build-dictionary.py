"""Rebuild offline lexical data: python3 scripts/build-dictionary.py /tmp/webster1913.json.
Source is pinned in src/lib/corpus/dictionary-source.md. No downloads at runtime.
"""
import collections
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
RULES = {
    'clothing': r'\b(garment|clothing|vestment|underwear|headdress|footwear|worn on the|worn by|dress worn)\b',
    'food': r'\b(food|edible|eatable|bread|cheese|a dish|beverage|drink made)\b',
    'weather': r'\b(weather|rainfall|snowfall|a wind|atmospheric|a storm|a fog)\b',
    'animals': r'\b(a bird|of birds|a fish|of fishes|a mammal|an animal|a quadruped|an insect|of insects|a reptile|a species of (bird|fish|snake|beetle|moth|butterfly))\b',
    'trees': r'\b(a tree|a shrub|a species of (tree|oak|pine)|a genus of (trees|shrubs))\b',
    'buildings': r'\b(a building|a house|a dwelling|a structure|a room|an edifice|a bridge|a chapel|a church)\b',
    'occupations': r'^(one|a person|a man|a woman) (who|employed).{0,50}\b(makes|manufactures|repairs|works|sells|teaches|builds|tends|cultivates|weaves|bakes|fishes|carves|engraves|employed)\b|\b(a workman|an artisan|a tradesman)\b',
    'tools': r'\b(a tool|an instrument|an implement|a utensil|a machine|a vessel for|a device|a contrivance)\b',
    'family': r'\b(kinship|a kinsman|a kinswoman|a relative|relationship by|a parent|a husband|a wife)\b',
    'geography': r'\b(a river|a valley|a mountain|a hill|a marsh|a lake|a tract of|a region of|a coast|a shore|a stream|a rock|a mineral)\b',
}
# Reviewed first-sense ambiguities; no new definitions are invented.
OVERRIDES = {'bodkin': 'tools', 'awl': 'tools', 'adz': 'tools', 'cooper': 'occupations', 'sandwich': 'food', 'shirt': 'clothing'}

def gloss(raw):
    text = re.sub(r'\[[^\]]*\]', '', raw)
    text = re.sub(r'\s+', ' ', text).strip()
    # Keep a complete short initial clause, never cut at an arbitrary character.
    text = re.split(r';| -- |\. (?=[A-Z"“])', text, maxsplit=1)[0].strip(' .-')
    if not 12 <= len(text) <= 260 or re.match(r'^(See|Same as|A variant|Alt\.)\b', text):
        return None
    return text + '.'

source = Path(sys.argv[1]).read_bytes()
books = json.loads((ROOT / 'src/lib/corpus/books.json').read_text())
attested = collections.Counter(re.findall(r'[a-z]+', ' '.join(p for b in books for p in b['paragraphs']).lower()))
entries = {}
for entry in json.loads(source):
    word = entry['word'].lower()
    if word in entries or not re.fullmatch(r'[a-z]{3,18}', word):
        continue
    for definition in entry.get('definitions', []):
        short = gloss(definition)
        if not short:
            continue
        category = OVERRIDES.get(word)
        if not category and entry.get('pos') == 'n.':
            category = next((cat for cat, pattern in RULES.items() if re.search(pattern, short, re.I)), None)
        # Category concepts plus vocabulary actually used in our anthology.
        if category or attested[word] >= 2:
            entries[word] = [category, short]
            break
out = ROOT / 'src/lib/corpus/dictionary.json'
out.write_text(json.dumps(dict(sorted(entries.items())), ensure_ascii=False, separators=(',', ':')) + '\n')
print(f'{len(entries)} headwords; {sum(bool(v[0]) for v in entries.values())} categorized; {out.stat().st_size} bytes')
print('Source SHA256:', hashlib.sha256(source).hexdigest())