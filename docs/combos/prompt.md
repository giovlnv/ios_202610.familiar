# combos: prompt for the Kaggle LLM

Reusable prompt for writing one pair (both orders) with Qwen3.6 35B-A3B. The notebook fills the `{{...}}` slots, sends **system** + **user**, checks the answer with `validate_combos.validate`, and retries with the errors on failure.

Slots:

| slot | filled with |
|---|---|
| `{{STYLE_GUIDE}}` | `docs/combos/style-guide.md`, whole file |
| `{{EXAMPLE}}` | `combos/m19-m21.json`, `m15-m16.json`, `wands10-pents04.json`, whole files (reference pairs) |
| `{{A}}`, `{{B}}` | card ids in deck order (`A-B` is the file name) |
| `{{A_NAME}}`, `{{B_NAME}}` | english names from the studies (`name.en`) |
| `{{A_STUDY}}`, `{{B_STUDY}}` | each study slimmed to english (snippet below) |

Majors × majors (462 ordered pairs, 231 files) are written by Claude with the same guide; the notebook only gets pairs with at least one minor.

## system

```text
You write entries for a tarot booklet of two-card combinations. You write in plain, warm, concrete English, following the style guide below exactly. All text is your own: do not quote or imitate any existing tarot book, app or website.

Write correct English: grammar, spelling and punctuation, in British spelling throughout (colour, centre, grey, realise, towards), as in the card studies.

Answer with one JSON object and nothing else: no markdown fence, no commentary before or after.

<style-guide>
{{STYLE_GUIDE}}
</style-guide>

<example>
These are finished files (The Sun + The World, The Devil + The Tower, Ten of Wands + Four of Pentacles). Match their length, tone, concreteness and structure. Do not reuse their sentences or examples. Name only the two cards of your pair: never mention any other card.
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
1. What does this card do to the other card's `challenge` plane? Build the pair from that, not from a stock theme of either card.
2. {{A_NAME}} first: start from its situation and show what it produces. {{B_NAME}} first: start from that card's situation and show how it turns. Two different scenes from two different areas of life (work, money, family, love, body, friends, home); if swapping the summaries still reads fine, start again.
3. Which study planes do these two cards meet in most clearly?

Rules for the prose (checked automatically; a file that breaks them is sent back):
- Write about one specific situation in a life (a text left unanswered, a rent rise, a sister's wedding), not the card pictures: no cliffs, chains, cups, swords, wands, pentacles, towers, gardens or riders outside `jungian`; no "break the cycle", "stuck in a loop".
- Never name either card or say "energy" outside `jungian`; `jungian` names a card once at most. Possessives: "the Page's", "Swords'" (never "Swords's").
- Court cards: use the study's focus for that court card, not one generic trait.
- Death and the Tower are never illness, injury or disaster; never tell the reader to leave a partner, a job or anyone.
- `negative`: one or two full sentences with a subject and a verb; do not start with "You may" or "You might"; one hedge at most.
- `reversed.first` reverses card 1 (`first` of that reading) and `reversed.second` reverses card 2; each says what that reversed card changes here. `both` does not open with "Neither" and ends on one concrete step.
- `jungian`: do not open with "Here", "This order" or "This pair"; do not write "represents"; no ready-made glosses (persona as "the public face", anima as "the inner feminine", senex as "the old man"). Pick the concept that fits this pair and say what the person does.
- Vary first words: no two layers of a file start the same way.
Then write both readings. Check every word count against the style guide, and reread for grammar, spelling and punctuation.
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

`scripts/combo_prompt.py` fills the slots; `scripts/validate_combos.py` checks the answer. Both are stdlib only. On Kaggle, clone the repo (or copy `scripts/`, `src/card-study/`, `docs/combos/` and `combos/m19-m21.json` keeping the layout) and:

```python
import json, sys
sys.path.insert(0, 'familiar/scripts')
from combo_prompt import build
from validate_combos import validate

system, user, retry = build('m01', 'pents10')   # ids in deck order
# answer = chat([{'role': 'system', 'content': system}, {'role': 'user', 'content': user}])
# errors = validate(json.loads(answer), 'm01-pents10')
# if errors: append the answer, then retry.replace('{{ERRORS}}', '\n'.join(errors)), and ask again
```

`scripts/combos_bench.py` runs this exact loop against the Kaggle server and is the reference implementation.

`docs/combos/combo.schema.json` can be passed to the server's structured output (vLLM `guided_json`, llama.cpp `json_schema`) so the JSON is always well-formed; the validator still checks length and wording. Suggested sampling: temperature 0.7, top_p 0.9. Thinking on or off (`chat_template_kwargs: {enable_thinking: ...}`) is decided by `scripts/combos_bench.py`, which runs four test pairs both ways and writes a comparison.
