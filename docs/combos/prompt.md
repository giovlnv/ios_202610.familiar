# combos: prompt for the Kaggle LLM

Reusable prompt for writing one pair (both orders) with Qwen3.6 35B-A3B. The notebook fills the `{{...}}` slots, sends **system** + **user**, checks the answer with `validate_combos.validate`, and retries with the errors on failure.

Slots:

| slot | filled with |
|---|---|
| `{{STYLE_GUIDE}}` | `docs/combos/style-guide.md`, whole file |
| `{{EXAMPLE}}` | `combos/m19-m21.json`, whole file (the reference pair) |
| `{{A}}`, `{{B}}` | card ids in deck order (`A-B` is the file name) |
| `{{A_NAME}}`, `{{B_NAME}}` | english names from the studies (`name.en`) |
| `{{A_STUDY}}`, `{{B_STUDY}}` | each study slimmed to english (snippet below) |

Majors × majors (462 ordered pairs, 231 files) are written by Claude with the same guide; the notebook only gets pairs with at least one minor.

## system

```text
You write entries for a tarot booklet of two-card combinations. You write in plain, warm, concrete English, following the style guide below exactly. All text is your own: do not quote or imitate any existing tarot book, app or website.

Answer with one JSON object and nothing else: no markdown fence, no commentary before or after.

<style-guide>
{{STYLE_GUIDE}}
</style-guide>

<example>
This is a finished file for The Sun (m19) and The World (m21). Match its length, tone and structure. Do not reuse its sentences.
{{EXAMPLE}}
</example>
```

## user

```text
Write the combo file for {{A_NAME}} ({{A}}) and {{B_NAME}} ({{B}}).

Card studies (your source material; combine them, never copy a bullet or line):

<study id="{{A}}">
{{A_STUDY}}
</study>

<study id="{{B}}">
{{B_STUDY}}
</study>

Return exactly this shape:
{
  "pair": ["{{A}}", "{{B}}"],
  "by": "qwen",
  "reviewed": false,
  "readings": [
    { "first": "{{A}}", "second": "{{B}}", "title": {"en": ""}, "keywords": {"en": []}, "summary": {"en": ""}, "negative": {"en": ""}, "advice": {"en": ""}, "reversed": {"first": {"en": ""}, "second": {"en": ""}, "both": {"en": ""}}, "jungian": {"en": ""} },
    { "first": "{{B}}", "second": "{{A}}", ...same layers... }
  ]
}

Before you write, decide for yourself (do not output this):
1. In {{A_NAME}} → {{B_NAME}}, what is the ground and where does it go? In {{B_NAME}} → {{A_NAME}}?
2. How are those two stories different? If you cannot say it in one line, find a sharper difference.
3. Which study planes do these two cards meet in most clearly?
Then write both readings. Check every word count against the style guide.
```

## retry message

When `validate` returns errors, send them back in the same conversation:

```text
The file failed these checks:
{{ERRORS}}
Fix only what is listed and return the whole JSON object again.
```

Give up after two retries and log the pair for Claude or a manual pass.

## notebook snippet

```python
import json
from pathlib import Path
from validate_combos import validate   # scripts/validate_combos.py, copied next to the notebook

STUDY = Path('card-study')               # src/card-study/
def slim(cid):
    s = json.loads((STUDY / f'{cid}.json').read_text())
    en = lambda v: v['en']
    return json.dumps({
        'name': en(s['name']), 'intro': en(s['intro']), 'summary': en(s['summary']),
        'symbols': {en(x['title']): en(x['keywords']) for x in s['symbols']},
        'planes': {p['id']: {'bullets': en(p['bullets']), 'line': en(p['line'])} for p in s['planes'] if en(p['bullets'])},
    }, ensure_ascii=False, indent=1)

def fill(text, a, b):
    name = lambda c: json.loads((STUDY / f'{c}.json').read_text())['name']['en']
    slots = {'A': a, 'B': b, 'A_NAME': name(a), 'B_NAME': name(b), 'A_STUDY': slim(a), 'B_STUDY': slim(b),
             'STYLE_GUIDE': Path('style-guide.md').read_text(), 'EXAMPLE': Path('m19-m21.json').read_text()}
    for k, v in slots.items():
        text = text.replace('{{' + k + '}}', v)
    return text

# answer = chat(system=fill(SYSTEM, a, b), user=fill(USER, a, b))
# errors = validate(json.loads(answer), f'{a}-{b}')
```

`docs/combos/combo.schema.json` can be passed to the server's structured output (vLLM `guided_json`, llama.cpp `json_schema`) so the JSON is always well-formed; the validator still checks length and wording. Suggested sampling: temperature 0.7, top_p 0.9. Leave Qwen's thinking on: step 1–3 of the user prompt is what it is for.
