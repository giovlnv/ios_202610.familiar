# combos: prompt for the Kaggle LLM

Reusable prompt for writing one pair (both orders) with Qwen3.6 35B-A3B. The notebook fills the `{{...}}` slots, sends **system** + **user**, checks the answer with `validate_combos.validate`, and retries with the errors on failure.

Slots (prompt v3, 11/12/2026: no real example files any more, angles assigned per order by `scripts/combo_angles.py`):

| slot | filled with |
|---|---|
| `{{STYLE_GUIDE}}` | `docs/combos/style-guide.md`, whole file |
| `{{EXAMPLE}}` | an abstract skeleton of one reading (what each layer does), so there is no content to copy |
| `{{A}}`, `{{B}}` | card ids in deck order (`A-B` is the file name) |
| `{{A_NAME}}`, `{{B_NAME}}` | english names from the studies (`name.en`) |
| `{{A_STUDY}}`, `{{B_STUDY}}` | each study slimmed to english (snippet below) |
| `{{ANGLE_1}}`, `{{ANGLE_2}}` | per order: area of life, which side (light or hard) of the ground card, the plane bullets of each card to build on |
| `{{PICTURES}}` | the words from both cards' pictures (symbol titles plus a few per major) banned outside `jungian` |
| `{{NO_CONCEPTS}}` | overused jungian ideas banned for this pair (puer, senex, trickster… unless the card calls for them) |

Majors × majors (462 ordered pairs, 231 files) are written by Claude with the same guide; the notebook only gets pairs with at least one minor.

## system

```text
You write entries for a tarot booklet of two-card combinations. You write in plain, warm, concrete English, following the style guide below exactly. All text is your own: do not quote or imitate any existing tarot book, app or website.

Write correct English: grammar, spelling and punctuation, in British spelling throughout (colour, centre, grey, realise, towards), as in the card studies. Use common words you are sure how to spell.

Answer with one JSON object and nothing else: no markdown fence, no commentary before or after.

<style-guide>
{{STYLE_GUIDE}}
</style-guide>

<format>
The shape of one reading, layer by layer. It describes what each layer does; it is not content.
{{EXAMPLE}}
</format>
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

Each order has an assigned angle. Build that reading from it; the two readings must not share a scene, a person or an image.

Reading 1, {{A_NAME}} first:
{{ANGLE_1}}

Reading 2, {{B_NAME}} first:
{{ANGLE_2}}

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

Rules (checked automatically; a file that breaks them is sent back):
- Each summary is one specific moment in the assigned area: who, what, where, in plain words (a sister who asks to borrow money again, a manager who moves the deadline). Not a list of possibilities ("the job, the relationship or the habit").
- The card pictures are not the person's life. Outside `jungian`, do not use these words or images, not even as a metaphor: {{PICTURES}}. Also no fog lifting, light breaking through, storms, tides, harvests, gardens, seeds or dances as images for what happens.
- No health, illness, diagnosis, doctors or the body healing as an example, for any card. Never tell the reader to leave a partner, a job or anyone.
- When an angle says "hard side", the reading is about that difficulty, honestly; it does not turn into good news by the end of the summary.
- Never name either card or say "energy" outside `jungian`. Possessives: "the Page's", "Swords'" (never "Swords's").
- Court cards: use the study's focus for that court card, not one generic trait.
- `negative`: one or two full sentences with a subject and a verb; do not start with "You may" or "You might"; one hedge at most.
- `reversed.first` reverses card 1 (`first` of that reading) and `reversed.second` reverses card 2; each says what that reversed card changes in this reading's scene. `both` does not open with "Neither" and ends on one concrete step.
- `jungian`: one idea per reading, a different idea in each reading, explained in your own words and tied to what the person in the scene does. Do not use: {{NO_CONCEPTS}}. Do not open with "Here", "This order", "This pair" or "Jung"; do not write "represents".
- Vary first words: no two layers of a file start the same way.
Then write both readings. Check every word count against the style guide, and reread every word for spelling.
```

## retry message

When `validate` returns errors, send them back in the same conversation:

```text
The file failed these checks:
{{ERRORS}}
Fix only what is listed and return the whole JSON object again.
```

Give up after five retries and log the pair for Claude or a manual pass.

## notebook snippet

`scripts/combo_prompt.py` fills the slots; `scripts/validate_combos.py` checks the answer. Both are stdlib only. On Kaggle, clone the repo (or copy `scripts/`, `src/card-study/`, `docs/combos/` and `combos/` keeping the layout) and:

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
