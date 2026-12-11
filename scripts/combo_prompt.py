"""Build the combo prompts in docs/combos/prompt.md for one pair. Used by combos_bench.py and the Kaggle notebook.

from combo_prompt import build; system, user, retry = build('m01', 'pents10')
`root` is a checkout of the repo (default: this one); only src/card-study and docs/combos are read.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from combo_angles import angles, banned_concepts, picture_words  # noqa: E402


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


SKELETON = '''{ "first": "<card 1 id>", "second": "<card 2 id>",
  "title": {"en": "<2-6 words naming the dynamic of this order, no card names>"},
  "keywords": {"en": ["<short noun phrase>", "<short noun phrase>", "<short noun phrase, only true for this order>"]},
  "summary": {"en": "<sentence 1: the situation card 1 describes, as one moment in the assigned area of life.> <sentence 2: how it moves towards card 2.> <sentence 3: what it looks like in that life now.>"},
  "negative": {"en": "<1-2 full sentences: how this order goes wrong in that same scene.>"},
  "advice": {"en": "<1-2 imperative sentences: one thing to do this week in that scene.>"},
  "reversed": {
    "first": {"en": "<1-3 sentences: card 1 reversed (blocked, turned inward, too much or too little, delayed), card 2 upright: what changes in the scene.>"},
    "second": {"en": "<1-3 sentences: card 1 upright, card 2 reversed: what changes in the scene.>"},
    "both": {"en": "<1-3 sentences: both reversed, what stalls, ending on one concrete step.>"}},
  "jungian": {"en": "<2-4 sentences: one named Jungian idea, explained in a few words of your own, shown in what this person does; its gift and its risk.>"} }'''


def angle_text(g, root=ROOT):
    side = ('its hard side, from its challenge plane' if g['hard'] else f"its light side, from its {g['ground_plane']} plane")
    return (f"- Area of life: {g['area']}.\n"
            f"- Ground ({study(g['ground'], root)['name']['en']}): {side}: {'; '.join(g['ground_bullets'])}.\n"
            f"- Direction ({study(g['direction'], root)['name']['en']}), from its {g['direction_plane']} plane: "
            f"{'; '.join(g['direction_bullets'])}.")


def fill(text, slots):
    return re.sub(r'\{\{(\w+)\}\}', lambda m: slots.get(m[1], m[0]), text)


def build(a, b, root=ROOT):
    """System, user and retry templates for the pair a-b (a before b in deck order). Retry keeps {{ERRORS}}."""
    system, user, retry = prompts(root)
    slots = {
        'A': a, 'B': b, 'A_NAME': study(a, root)['name']['en'], 'B_NAME': study(b, root)['name']['en'],
        'A_STUDY': slim(a, root), 'B_STUDY': slim(b, root),
        'STYLE_GUIDE': (root / 'docs/combos/style-guide.md').read_text(),
        'EXAMPLE': SKELETON,
        'PICTURES': ', '.join(sorted(set(picture_words(a, root)) | set(picture_words(b, root)))),
        'NO_CONCEPTS': ', '.join(banned_concepts(a, b)),
    }
    for i, g in enumerate(angles(a, b, root), 1):
        slots[f'ANGLE_{i}'] = angle_text(g, root)
    return fill(system, slots), fill(user, slots), retry
