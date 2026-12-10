"""Review-pass hints for combo files (not a gate; validate_combos.py is the gate).

python3 scripts/combos_review_lint.py [files...]
Flags the patterns the first qwen review found overused: card names and "<card> energy" in the prose,
template phrases, hedging, and summaries of the two orders that share too many words.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_combos import NAME_RE  # noqa: E402

TEMPLATES = [
    r'stuck in a loop', r'waiting for a sign', r'the senex, the old man', r'the anima, the inner feminine',
    r'the persona, the public face', r'transcendent function at work', r'\bthis (pair|order)\b', r'^Neither the',
    r'^Here the', r'\bthe gift is that\b', r'\bhollow\b', r'tastes like ash', r'\byou are stuck\b',
    r'\bthe (inner|outer) work\b', r'\benergy\b',
]
HEDGE = re.compile(r'\b(may|might|perhaps|could)\b')


def lint(d):
    out = []
    a, b = d['pair']
    for i, r in enumerate(d['readings']):
        layers = {'summary': r['summary']['en'], 'negative': r['negative']['en'], 'advice': r['advice']['en'],
                  'jungian': r['jungian']['en'], **{f'reversed.{k}': r['reversed'][k]['en'] for k in ('first', 'second', 'both')}}
        hedges = 0
        for k, v in layers.items():
            if k != 'jungian' and (NAME_RE[a].search(v) or NAME_RE[b].search(v)):
                out.append(f'[{i}].{k}: names a card (talk about the situation)')
            for t in TEMPLATES:
                if re.search(t, v, re.I | re.M):
                    out.append(f'[{i}].{k}: template "{t}"')
            hedges += len(HEDGE.findall(v))
        if hedges > 3:
            out.append(f'[{i}]: {hedges} hedges (may/might/perhaps/could)')
    w = [set(re.findall(r'[a-z]+', r['summary']['en'].lower())) for r in d['readings']]
    if len(w[0] & w[1]) / len(w[0] | w[1]) > 0.3:
        out.append('summaries of the two orders share many words: check they tell different stories')
    return out


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'combos'
    files = [Path(p) for p in sys.argv[1:]] or sorted(root.glob('*.json'))
    for f in files:
        for msg in lint(json.loads(f.read_text())):
            print(f'{f.name} {msg}')
