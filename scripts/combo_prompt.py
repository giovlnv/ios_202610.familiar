"""Build the combo prompts in docs/combos/prompt.md for one pair. Used by combos_bench.py and the Kaggle notebook.

from combo_prompt import build; system, user, retry = build('m01', 'pents10')
`root` is a checkout of the repo (default: this one); only src/card-study, docs/combos and combos/m19-m21.json are read.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def prompts(root=ROOT):
    md = (root / 'docs/combos/prompt.md').read_text()
    block = lambda h: re.search(rf'^## {h}\n.*?```text\n(.*?)```', md, re.S | re.M)[1].strip()
    return block('system'), block('user'), block('retry message')


def study(cid, root=ROOT):
    return json.loads((root / 'src/card-study' / f'{cid}.json').read_text())


def slim(cid, root=ROOT):
    s, en = study(cid, root), (lambda v: v['en'])
    return json.dumps({
        'name': en(s['name']), 'intro': en(s['intro']), 'summary': en(s['summary']),
        'symbols': {en(x['title']): en(x['keywords']) for x in s['symbols']},
        'planes': {p['id']: {'bullets': en(p['bullets']), 'line': en(p['line'])} for p in s['planes'] if en(p['bullets'])},
    }, ensure_ascii=False, indent=1)


EXAMPLES = ('m19-m21', 'm15-m16', 'wands10-pents04')


def fill(text, slots):
    return re.sub(r'\{\{(\w+)\}\}', lambda m: slots.get(m[1], m[0]), text)


def build(a, b, root=ROOT):
    """System, user and retry templates for the pair a-b (a before b in deck order). Retry keeps {{ERRORS}}."""
    system, user, retry = prompts(root)
    slots = {
        'A': a, 'B': b, 'A_NAME': study(a, root)['name']['en'], 'B_NAME': study(b, root)['name']['en'],
        'A_STUDY': slim(a, root), 'B_STUDY': slim(b, root),
        'STYLE_GUIDE': (root / 'docs/combos/style-guide.md').read_text(),
        'EXAMPLE': '\n\n'.join((root / 'combos' / f'{e}.json').read_text() for e in EXAMPLES),
    }
    return fill(system, slots), fill(user, slots), retry
