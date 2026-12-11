# combos: review log (combos-format)

The full review log (passes 1 and 2, what reviewers fix) is on the `combos-review` branch. This file only holds the prompt tests run on combos-format; merge it into that log when the branches meet.

## prompt v3 test (11/12/2026)

Issue #9, option 3: rework the Qwen prompt against the faults found in qwen pass 2, test it on 20 pairs not yet written, review those blind and measure how much survives.

### what changed (prompt v3)

- **Angles per order** (`scripts/combo_angles.py`, deterministic per pair): each reading gets its own area of life (12 areas; no health or body), the ground card's plane (light side, or its `challenge` plane), and a different plane of the other card. Exactly one reading reads the ground card's hard side; in major × minor pairs it is always the major's, so the Sun can't be "fog lifts, joy arrives" every time. A card never gets the same plane in both readings.
- **No real few-shot files.** `{{EXAMPLE}}` is now an abstract skeleton of one reading (what each layer does), so there is nothing to copy.
- **Card pictures banned per pair**: nouns from both cards' symbol titles plus a few per major (sun, moon, dog, trumpet, coffin, tower…), and stock images (fog, storm, tide, harvest, garden, seeds, dance, "light breaks"), outside `jungian`.
- **New checks in `combo_style.py`**: illness/health/doctor for every pair (not only Death and Tower); picture words; stock images; "the X, the Y or the Z" scene lists; a mirror check on content words shared by the two orders' summary, negative and advice (> 0.12 Jaccard; the old 0.4 summary check never fired); the same jungian concept in both orders; overused concepts (puer, senex, trickster, divine child, transcendent function, nigredo, persona) unless the card calls for them; "Jung saw…", "the shadow of X with the gift of Y"; more gloss patterns ("senex, the wise old man", "puer, the eternal youth", "animus, the inner masculine").
- **Typo check** (no aspell or hunspell on ares, so stdlib only): a word unknown to the card studies, the style guide, Claude-written or reviewed combos and words qwen uses twice or more, that is ≥ 0.9 similar to a known word, or has capitals inside it ("surfACING"). It is flagged once per pair: if the model keeps a lowercase word on retry, it counts as a rare real word. Mixed-case words are always flagged.
- **Style guide**: the jungian rule no longer gives "the persona, the public face" as the model to follow (Qwen copied the gloss pattern everywhere).
- Retries 3 → 5. `scripts/combos_try.py` runs the prompt on chosen pairs into any directory, without touching `combos/` or git.
- Thinking stays off (not retested; the test already averages 78 s per pair).

### test

20 unwritten pairs: 7 major × minor (World, Empress, Hanged Man, Judgement, Wheel, High Priestess, Tower), 3 court × court, 4 with one court, 6 pip × pip. They were generated with `combos_try.py` into `~/combos-runs/test-v3/` (not in `combos/`) and reviewed blind by four reviewers using the pass-2 brief (style guide plus this log's rules; "fix what fails, keep what works"; the reviewers were not told which prompt wrote the files). The reviewed copies are in `~/combos-runs/test-v3/reviewed/`. Similarity is the same as pass 2: a word-level `difflib` ratio per layer between generated and reviewed text (`~/combos-runs/measure_v3.py`; it gives 0.12 on the 55 pass-2 new-prompt files, against the 0.11 measured then). "Kept" means a ratio ≥ 0.6 (light edit or untouched).

| | pairs | passed checks | s/pair | tries/pair | word similarity | layers kept (≥ 0.6) | readings kept (≥ 7 of 9 layers) |
|---|---|---|---|---|---|---|---|
| pass 2, new prompt (8e9fc8d) | 55 | – | ~55 | ~2 | 0.11–0.12 | 0% | 0 of 110 |
| prompt v3 | 20 | 19 (1 failed after 6 tries) | 78 (median 69) | 3.4 (none first try) | **0.25** | **14%** (7% untouched) | 1 of 38 |

Reviewers differed a lot: per batch of five pairs the similarity was 0.23, 0.18, 0.11 and 0.54 (layers kept 13%, 4%, 0% and 43%). The last reviewer kept most of wands10-pents01 and swords07-pents04 almost as written; the third rewrote 18 of 20 readings. With one reviewer per batch, it can't be told whether that last batch was better or its reviewer more lenient. Pass 2 showed no such spread (every batch ~0.1).

Per layer (similarity / kept): title 0.29 / 24%, summary 0.22 / 8%, negative 0.30 / 18%, advice 0.31 / 21%, keywords 0.17 / 11%, reversed first/second/both 0.27 / 0.25 / 0.25 (11–16%), jungian 0.19 / 3%.

What got better, per the reviewers and the checks:

- **Mirrored orders are gone**: the two orders share 0.04 content words on average, and reviewers no longer flagged mirroring. Every pair has two scenes in two areas of life.
- **Fewer pictures and illness examples**: the checks caught 28 picture words and several "doctor"/"health" examples during the retries, and none reached the reviewers.
- **The major's hard side is used.** The Empress reading on family provision and the Hanged Man reading on martyrdom were kept largely as written.
- **No few-shot copying**: the skeleton gives Qwen nothing to lift. One jungian line copied the style guide's own example sentence instead.

What did not:

- **Wrong card meanings are now the main fault** (about half the rewritten readings). The assigned area and plane pull a card off its core: two Pages forced into "dating", the Tower read through a calm plane with no collapse in it, the Nine of Pentacles turned into parents' money, the Eight of Wands into "a sudden insight", the Queen of Wands reduced to her challenge, and the Queen of Pentacles into "a partner who does the chores". Qwen follows the angle literally instead of fitting it to the card.
- **Jungian is still stock** (3% kept). Banning names moves Qwen to the next stock idea (Great Mother "nourishing and smothering", "the ego builds a wall"). The anima gloss survived all six tries on the pair that failed.
- **Generic or thin scenes** remain in about a third of the summaries ("a nice dinner or a comfortable piece of furniture"), plus study lines copied ("sailing too close to the wind").
- **Typos still get through** ("overcompensng", "analysING"). "analysING" got past through the keep-on-retry rule; mixed case is now always flagged. The wordlist check also flags rare real words ("provision", "procrastinating", "concession").
- **Slower**: 78 s and 3.4 tries per pair, against ~55 s and ~2 tries, mostly on retries for picture words and overused concepts.

### verdict

Twice as much survives as before (0.25 against 0.12; 14% of layers kept against 0%), but 37 of 38 readings were still mostly rewritten (fewer than 7 of 9 layers kept), and three of the four reviewers rewrote nearly everything. Review would still be a full rewrite of nearly every file, not light editing. The remaining faults (card meaning, jungian depth, scene quality) are judgement, not patterns a regex or a prompt rule catches. If Qwen keeps writing, use prompt v3 (better than the 22:48 prompt on every measure except speed), ideally with the area as a suggestion the card may override rather than an order. If review is meant to be light, Claude writes the remaining ~1,660 pairs.
