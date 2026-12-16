# combos: review log

Where the review pass stands, so later passes continue instead of starting over. A reviewed file has `"reviewed": true`; this log says what was done and what to look for.

## how to find what is left

```bash
python3 -c "import json,glob; print('\n'.join(sorted(f for f in glob.glob('combos/*.json') if not json.load(open(f))['reviewed'])))"
```

Every file touched must pass `python3 scripts/validate_combos.py <files>`. `python3 scripts/combos_review_lint.py <files>` lists the patterns below (hints, not a gate).

## what the review checks

Style guide rules (`style-guide.md`), plus what the qwen files got wrong most often:

1. **Talking about the cards.** Qwen names the cards in ~40% of summaries and ~75% of jungian layers ("The Empress energy is delayed", "The Hermit represents..."). Summary, negative, advice and reversals talk about the situation, never the cards. Jungian may name a card once at most, and mostly should not: it maps the reader's psyche, not the card image.
2. **"energy"**: ~800 uses ("the Empress energy", "the energy is blocked"). Say what it actually is: the care, the drive, the money, the attention.
3. **Templates repeated across files**: "stuck in a loop of", "waiting for a sign that never comes", "Neither the X nor the Y..." opening `reversed.both`, "Here the..." / "This order shows..." opening jungian, "You may" opening `negative`, "hollow". Vary them.
4. **Stock jungian glosses**: "the senex, the old man who...", "the anima, the inner feminine principle", "the persona, the public face", "the transcendent function at work", applied to nearly any pair. Senex/puer and anima often misapplied (e.g. a Five of Swords as senex). Pick the concept that fits this pair, explain it in a few words of its own, and say what the person does.
5. **Hedging**: may/might/perhaps in most layers. One hedge per reading is plenty; say it plainly.
6. **Tarot meanings**: check each card against its study (`src/card-study/<id>.json`); qwen sometimes drifts (suit or rank misread, court cards made generic).
7. **Order**: the two summaries must tell different stories (card 1 is the ground, card 2 the direction). Rewrite one if swapping them would still read fine.
8. **British spelling, grammar, sentence counts, no emojis**: the validator catches most; also learned/spelled/burned (use learnt/spelt/burnt only where natural; "learned" is fine British too) and comma splices.
9. **Repetition across layers** of one reading (same image or phrase in summary, advice and reversal).

## done

| pass | files | who | notes |
|---|---|---|---|
| majors × majors | 231 (`m..-m..`) | claude, reviewed by claude | batches 1–9 + cross-batch pass (commits up to c5424e8) |
| qwen pass 1 | 908, see below | claude | first review of the qwen files present on 10/12/2026 |
| qwen pass 2 | 162 + 1 sample, see below | claude | the rest of the qwen run up to 11/12 00:25: 107 old-prompt, 55 new-prompt files |
| claude pass | 269 leftovers + 1429 new pairs, see below | claude, reviewed by a separate claude read | review batches 1–9, then claude batches 1–55 (wands03–wands14, cups01–cups14, swords01–swords14, pents01–pents13) on combos-claude, PR #30; every pair now has a file |

### qwen pass 1 (10/12/2026)

Batches are runs of ~50 files in file-name order, one reviewer each, then checked and committed by the lead. Batches 00–11 are the 590 qwen files on combos-review at 91f2a61; 12–18 are qwen files copied in from combos-format later on 10/12 (only files already committed there; never a file still being written).

| batch | files | pairs |
|---|---|---|
| 00 | 49 | m00-cups02 … m00-wands10 |
| 01 | 50 | m00-wands11 … m01-wands06, + m02-swords03 (missed by 02) |
| 02 | 50 | m01-wands07 … m02-wands02 |
| 03 | 49 | m02-wands03 … m03-swords10 |
| 04 | 48 | m03-swords11 … m04-swords03 |
| 05 | 50 | m04-swords04 … m05-pents12 |
| 06 | 49 | m05-pents13 … m06-pents07 |
| 07 | 49 | m06-pents08 … m07-pents02 |
| 08 | 49 | m07-pents03 … m08-cups12 |
| 09 | 49 | m08-cups13 … m09-cups05 |
| 10 | 49 | m09-cups06 … m09-wands14 |
| 11 | 48 | m10-cups01 … m10-wands14 |
| 12 | 44 | m10-pents09 … m11-wands01 |
| 13 | 44 | m11-wands02 … m12-swords04 |
| 14 | 43 | m12-swords05 … m13-pents06 |
| 15 | 43 | m13-pents07 … m14-cups09 |
| 16 | 43 | m14-cups10 … m14-wands12 |
| 17 | 43 | m14-wands13 … m15-wands14 |
| 18 | 20 | m15-pents03 … m16-wands12 (the qwen files committed on combos-format by 17:41) |
| 19 | 20 | m16-cups01 … m16-wands14 (committed on combos-format at 18:00) |
| 20 | 20 | m16-pents01 … m16-swords14 (committed on combos-format at 18:22) |
| 21 | 28 | m16-pents12 … m17-pents14 (old prompt, combos-format eb56626–273a5f7) |
| 22 | 28 | m17-swords01 … m17-wands14 (old prompt, combos-format ffe74d1–273a5f7) |
| 23 | 26 | m18-cups01 … m18-pents12 (old prompt, combos-format 23ae475–73314dd) |
| 24 | 25 | m18-swords01 … m18-wands14 (old prompt, combos-format 23ae475/09062d5) |
| 25 | 16 | m19-cups02 … m19-pents04 (new prompt, combos-format d3a0b65/8d9cc3f) |
| 26 | 24 | m19-swords01 … m19-wands14 (new prompt, combos-format d3a0b65/8d9cc3f) |
| 27 | 15 | m18-pents13 … m20-wands05 (new prompt, combos-format 3a0457e/f9cc4ee, committed 00:17–00:25 on 11/12) |

Batches 21–27 (10–11/12/2026) are qwen pass 2, below. Reference samples: `wands10-pents04` reviewed in pass 2 (concrete scenes in both summaries, two fragment negatives rewritten; combos-format's few-shot copy is the older text). `cups12-swords14` and `m00-cups01` were reviewed in the claude pass follow-up (13/12/2026).

Since batch 12 the reviewer brief adds two rules, now also in `combos_review_lint.py`:

- **`negative` is full sentences.** Qwen writes ~60% of cautions as verbless gerund fragments ("Turning closeness into a ledger."), and reviewers copied the shape; ~490 were rewritten across batches 07–19 plus a sweep.
- **Reviewers make their own templates.** Rewriting a batch of one major against 44 minors, reviewers fell into "X and Y are both stalled" (62 of 88 `both` in one batch), "The ending…" opening 64 of 172 reversals, "Jung saw" opening ~20 jungian, "The gift is… The shadow is…" closing ~95% of jungian, "Write down" opening advice, "X comes first:" opening summaries. Cap: no first-two-word opener more than 4 times per layer per batch.

### systematic qwen problems worth fixing in the prompt (`prompt.md`)

Seen in every batch of pass 1, roughly in order of cost to fix:

1. **One story per major.** Every pair with a given major gets the same frame: Emperor "structure meets X" (persona or senex gloss every time), Hierophant "a feeling seeks a container" (marriage, church, school), Justice "you weigh it and it hurts", Temperance "you find balance", Devil "a hidden habit plus the minor" or "you see the chain and keep it", Tower the same three disasters (redundancy, a partner leaving, a health scare), Death as a literal health event (~8 readings, close to a health verdict). Prompt fix: give the major's `challenge` plane explicitly and ask what this particular minor does to it; forbid illness as Death's example.
2. **Mirrored orders.** In ~30–70% of pairs the second reading is the first turned round ("A feeling finds a form" / "Tradition meets the feeling"), so the swap test passes. Prompt fix: "card 1 first: start from its situation and show what it produces; card 2 first: start from the other card's situation and show how it turns."
3. **Card art instead of a life.** Cliffs, chains, cellars, scales, spilled cups, ships, the rider at the gate, gardens and harvests stand in for the concrete example in ~1/3–1/2 of summaries. Prompt fix: ban each card's own symbols outside `jungian`; ask for one specific scene, not the "the job, the relationship, the old identity" triplet.
4. **Card names and "energy" in the prose,** with a wrong possessive ("Page of Cups's", "Swords's"). Still ~40% of summaries.
5. **Stock jungian:** "Here the…" openers, "X represents…", persona/senex/anima/transcendent function on any pair (Justice as "the transcendent function", a Five of Swords win as senex), alchemy stages as filler, both cards cast in a role each.
6. **Fragment negatives** (above) and stacked hedges in `negative` ("You might… Or you may…").
7. **Reversals that don't track the card:** `second` describing card 2 upright with a twist, `first`/`second` swapped (m00-pents06), `both` ending on "break the cycle" or a gnomic line with no concrete step.
8. **Court cards flattened** to one trait ("the Knight's steady hands") instead of their study focus; minor meanings drift (Two of Wands as plain planning, Five of Pentacles as plain lack).
9. **Slips the validator misses:** broken verb forms ("You are still replay the argument"), keyword typos ("Mean leading to mastery"), one reading telling the person to leave a relationship (m07-cups13), stock openers per major ("You have the tools and the will" on every Magician-first reading), repeated titles across files.


### qwen pass 2 (10–11/12/2026): old prompt vs new prompt

Batches 21–24 are the 107 qwen files committed on combos-format between 18:36 and 19:59 on 10/12, written with the old prompt. Batches 25–27 are the 55 files committed between 23:30 on 10/12 and 00:25 on 11/12 (Sun pairs, two Moon, four Judgement), written with the new prompt (8e9fc8d: challenge-plane framing, two scenes from two areas of life, no card pictures or names, combo_style.py checks with retries). Same reviewer brief for both (fix what fails, keep what works; batch 27 was reviewed by the lead directly); change measured word by word against the qwen originals.

| | files | combo_style.py hits as generated | layers changed | word similarity to original | readings kept mostly as written |
|---|---|---|---|---|---|
| old prompt (21–24) | 107 | 107/107 files | 100% | 0.10 | 0 of 214 |
| new prompt (25–27) | 55 | 0/55 files | 100% | 0.11 | 0 of 110 |

**Did the prompt fix work?** For what a regex can see, yes: no card names, no "energy", no "Neither"/"You may" openers, no stock glosses or "Here the…" jungian. For what the review is about, no: the new-prompt files needed exactly as much rewriting as the old ones. The faults moved under the regexes instead of going away:

- **One story per major, still** (~70 of 80 Sun readings): "the fog lifts, joy and clarity arrive" with the minor added on; almost none used the Sun's challenge plane (illusion, forced joy, ignoring the shadows), though the prompt asks for it. Old-prompt Star (~106/112) and Moon (~100/102) readings had the same fault.
- **Card pictures as metaphor** (~68 of 80): the regex bans the words "cups/swords/towers", so qwen writes "the sun breaks through", "the dance", "the boat and far shore", "the blindfold and mud", "balls in the air" instead. Old prompt: ~175 of 214.
- **Mirrored orders** (~30 of 40 pairs, vs ~72 of 107 old): the second order is still the first turned round; the 0.4 word-overlap check is too loose to catch it.
- **Stock jungian under new names** (~65 of 80): puer/senex/trickster/divine child/transcendent function/nigredo on nearly every pair, "Jung saw", "the shadow of X with the gift of Y"; the gloss regexes only catch the exact phrases.
- **Generic scene triplets** (~35 of 48 in batch 26): "the job, the relationship, the habit".
- **New: copying the few-shot examples.** m19-pents03 (the reading that ends on the Sun) was lifted almost word for word from m19-m21; m19-pents01 reused its reversal lines.
- **Health still leaks in** for majors other than Death/Tower ("medical results are clear", "a diagnosis improves"): the ILLNESS check only applies to m13/m16. Old prompt: ~10 illness examples across Star/Moon.
- **Batch 27 (Judgement, Moon and Sun pairs, written after 00:00) showed the same faults**: Judgement as "the trumpet sounds" with "thank the universe", gardens, dancing and a cellar; the Moon as "the dark tide" and "the howling dog"; "Health as capital" and "the body that has finally healed" as Sun/Judgement examples; jungian still "the senex, the rigid ruler" and "the wealthy man in the card". The new checks did not catch any of it.
- Typos survive the retries ("replayting", "Treaching", "analyscing"; old prompt: "surfACING", "Integrting").

Suggestions for the next prompt/run: apply the illness check to every pair; ban each card's own symbols by list per card (sun, child, horse, sunflower, moon, dog, wolf, crayfish, pool, star, ship, blindfold…) outside jungian; tighten the mirror check (shared content words, or require a different life area named per order); add a check for long n-gram overlap with the few-shot files; give the major's challenge bullets explicitly in the user message. Realistically every qwen file still needs a full rewrite, so the review cost per file is the same either way.

The four titles repeated across files from earlier passes were made unique in the claude pass follow-up (13/12/2026).

### claude pass (11/12/2026, branch combos-claude, PR #30)

Mars chose Claude, not qwen, to write the remaining pairs. Every file here is `"by": "claude"`, written from scratch (no qwen text), English only.

- **Review batches 1–9:** the 269 Claude-written files an earlier run left uncommitted (245 unreviewed, 7 failing the validator), reviewed against "what the review checks" above and committed.
- **Claude batches 1–28:** new pairs, about 25–30 per batch, grouped by first card (wands03 … wands14, cups01 … cups14, swords01 … swords14 and pents01 … pents13; 1429 new pairs, none missing after batch 55). Each batch is written (by the lead or a helper), then given a separate review read before `"reviewed": true`, then the validator and `combo_style.py` hints, then committed. Batches 1–23 were read by a different Claude instance; batches 24–28 were written and then re-read by the lead alone, because the run's helper budget was spent, so they are the ones most worth a spot check.

- **Claude batches 29–34 (12/12/2026):** cups05 … cups10, 207 files. Each batch was written by one Claude and read by another: cups05, cups06 and cups09 were written by a helper and read by the lead; cups07, cups08 and cups10 were written by the lead and read by a helper. The reads of helper drafts mostly stripped name-drops ("Jung called…", "in Jung's sense", "Jungians call"), about 35 per batch, which are now banned in the writer brief. The reads of the lead's drafts mostly fixed opener templates (27 of 32 Ten of Cups `reversed.first` lines opened "The family…"; "You stay" opened 23 Eight of Cups `both` lines), thin second readings and repeated "leave the job to find meaning" stories (about 25 of 68 Eight of Cups readings, now given other things to leave: a chess circuit, a church, a forum, a degree).

- **Claude batches 35–39 (12/12/2026):** cups11 … cups14 and swords01, 144 files. cups11 and cups14 were written by a helper (cups11 read by another helper, cups14 read by the lead); cups12, cups13 and swords01 were written by the lead and read by a helper. Faults the reads fixed: one card's theme taking over a whole batch (24 of 29 Knight of Cups readings were romances; 8 were turned into other quests); scene clusters across a batch (widowers and late romances, relatives moving in after a divorce, bereavements, rescues by a sister); the four functions and Eros named in a third of the jungian layers; and template openers ("A clear X can make you…" opening 17 Ace of Swords negatives). Settings that kept recurring across first cards (secret novels, beekeeping, narrowboats, residents' association votes) were swapped in review.

- **Claude batches 40–45 (12/12/2026, later run):** swords02 … swords07, 141 files. swords02, swords03 and swords07 were written by helpers (swords02 and swords07 read by the lead, swords03 by another helper); swords04, swords05 and swords06 were written by the lead and read by a helper. Faults the reads fixed: one shape repeated in `reversed.both` across a whole batch ("[adj] and [adj], you neither X nor Y", "X and Y both stall": 33 rewritten in swords04 alone); the fixed card's theme flattening the batch (Five of Swords as "a cruel remark, then an apology" in about a third of readings; Six of Swords as a literal house or country move in 28 of 44 readings, cut to 18 by turning ten into other crossings: a role, a belief, a family); the lead's later files in each batch coming out thinner (short jungian, generic reversals); stock "the ego, the conscious self" glosses (17 in one batch); and scenes repeated across neighbouring batches (premium-bond wins, coding courses, translators, warehouses, bands), swapped in review.
- **Claude batches 46–51 (12/12/2026, same run):** swords08 … swords14 and pents01, 117 files. swords09 and swords10 were written by helpers and read by the lead; swords08, swords11, swords14 and pents01 were written by the lead and read by a helper; swords12 was written and re-read by the lead alone (helper budget spent), so it is the batch most worth a spot check. Faults the reads fixed: the two orders of a pair swapped into each other's slots (pents01-pents05) or telling one story (pents01-pents04); scenes repeated across batches (a vanished builder, a funded nephew's holiday, parish councils, orchards, organs, floods), swapped; concepts over the cap (four functions in 9 of 34 swords11 layers, persona, transcendent function, introversion of libido); card names leaking into jungian ("knight", "king", "the Seven's pause"); the reader gendered by a psyche figure ("he", "the man who…"); and the lead's later files again thinning (short jungian with no named idea).
- **Claude batches 52–55 (12/12/2026, last run):** swords13, pents02 … pents13, the final 93 pairs. Batch 52 (swords13, pents02, 27 files) and batch 54 (pents09 … pents13, 15 files) were written by the lead and read by a helper; batch 53 (pents03 … pents05, 30 files) and batch 55 (pents06 … pents08, 21 files) were written by helpers and read by the lead. Faults the reads fixed: in the lead's drafts, one reversal reading per card across the batch (Two of Pentacles reversed as "you pretend it is easy" in 11 of 12 `second` lines, Queen of Swords reversed as "it comes out sharp" in ~10 of 14, Ten reversed as "each in their own world", Queen of Pentacles reversed as "you doubt yourself" in 10 of 10, King of Pentacles reversed as "success at any cost" in 10 of 10, Knight reversed as inertia in 8 of 10: about 90 reversals rewritten using the other readings); "[adj] and [adj], you…" in ~45 of 54 `reversed.both` (44 rewritten); the later files again thinning (short jungian, stock fixes like "Turn it down."), and settings clustering (retirement, grandchildren, family firms, break-ups). In the helpers' drafts, mostly scenes clashing with the parallel writers (a cheese stall and a cheese shop, two sourdough starters, two people living alone for fifteen years, two "driving school chains", geology three times, a warehouse) and a few overused concepts (three night sea journeys, two wounded healers). Helpers also used ideas outside the style-guide list (temenos, metanoia, coniunctio, prima materia, opus, canalisation and regression of libido, participation mystique); they were kept where they fit. The two old samples are now reviewed too (see the follow-up below).

- **Follow-up on Mars's PR #30 answers (13/12/2026, same branch).** Six Jungian ideas outside the style-guide list were checked layer by layer: kept where they fit the pair and could be glossed in a few plain words, otherwise replaced with a listed concept. All six are now in the style guide's list with their gloss, and every "Jung used/borrowed/saw…" name-drop in those layers was cut.
  - temenos (25 layers), metanoia (6), prima materia (3) and opus (13): all kept; glosses were already there, name-drops removed (one metanoia layer also lost a card name).
  - coniunctio: kept in 31 of 35; replaced in 4 loose fits (cups14-swords14 → the four functions, m21-wands01 → inflation, wands05-pents02 → compensation, wands07-cups02 → shadow).
  - participation mystique: kept in 29 of 61 where merging with a group or a person is what the reading is about, with a plain gloss and at most a few layers opening on the term; replaced in 32 (persona, projection, Great Mother, inflation, four functions, the hero, enantiodromia, introversion of libido, Self, mandala, divine child, puer/senex, shadow, compensation, anima/animus, individuation). Rewritten by two helpers, read by the lead.
  - `cups12-swords14` and `m00-cups01` (the old samples) rewritten to this pass's bar: concrete scenes instead of "a person, a place or a project", no card names or "the King's questions", no stacked stock Jungian (feeling/thinking + transcendent function + senex), then `"reviewed": true`. Every file is now reviewed.
  - Titles made unique across all 6,006 readings: "Calm that sharpens the mind" stays on m14-swords01, "The verdict that keeps you awake" on m11-swords09, "The dream finds its home" on m03-cups12, "Nurturing the craft" on m03-pents08; the others became "Temper tamed into clarity" (m08-swords01), "A fair call clouded by doubt" (m11-m18), "A daydream given room" (m03-cups11) and "Care that becomes a living" (m03-pents03).
  - `scripts/combo_angles.py` and `scripts/combo_style.py` committed; `scripts/__pycache__/` ignored.
  - Not done: `combo_style.py` still flags "Jung saw/described" openers or card names in 21 jungian layers of these files that were outside this follow-up (the other reading of the pair); worth the same sweep as "this week".

What the separate review read fixed most often in Claude's own drafts:

- **Thin second readings.** The reading with card 2 first came out shorter and more generic than the first (short jungian, "the job, the family, the habit" scenes). Rewritten with their own scene.
- **Reversal templates across a batch.** With one card fixed against 30 others, the same reversal shape repeats: "The load is heavy, but you deny it…" as the `second` reversal of ~20 Ten of Wands readings, "The X was partly…" opening `first`, "[adjective] and [adjective], you…" opening `both`. Varied using the four readings (blocked, inward, too much/too little, delayed).
- **Third-person readings.** A few summaries told the story of a named person ("Ines works two jobs…") instead of "you". Rewritten in the second person.
- **Concept repetition.** Shadow, projection, complex and inflation drift to 5–8 uses per batch; capped at about 3 and replaced with ideas that fit (compensation, the four functions, enantiodromia, introversion of libido, identification with a role…).
- **Repeated settings and stock frames.** Across files the same scene came back (pottery classes in 40+ files, climbing gyms, hardware shops, swimming-pool campaigns, festivals) and a closing "X is the ground; Y is the direction" sentence spread through one writer's summaries. Settings were swapped and the sentence removed.
- **Small slips:** "burn out" as health wording, gendering the reader, "energy", titles over six words, banned phrases ("remember that", "not just", "unlock").

Left open: "this week" closes a large share of advice and reversal lines; worth a sweep when the pass is complete. First-two-word openers are capped per batch, so across neighbouring batches some (e.g. "You have" in summaries) still recur.

### pt pass (14/12/2026, branch combos-pt-rest)

Mars asked for the 2,772 pairs outside the majors in Brazilian Portuguese. Claude translates them from the reviewed English, following `pt.md` (same guide as the 231 majors pairs), about 30 files per batch grouped by first card: major-minor pairs first (1,232), then minor-minor (1,540). Each batch is translated, given a separate review read against `pt.md`, then merged with `combos_pt_merge.py` (which writes only files that pass `validate_combos.py --require-pt`) and committed.

| batches | files | first cards |
|---|---|---|
| 1 | 28 | m00 (Fool) with Cups and Pentacles; written by the lead, read by a helper |
| 2 | 28 | m00 (Fool) with Swords and Wands; written by a helper, read by the lead |
| 3 | 28 | m01 (Magician) with Cups and Pentacles; written by the lead, read by a helper |
| 4 | 28 | m01 (Magician) with Swords and Wands; written by a helper, read by the lead |
| 5 | 28 | m02 (High Priestess) with Cups and Pentacles; written by the lead, read by a helper |
| 6 | 28 | m02 (High Priestess) with Swords and Wands; written by the lead, read by a helper |
| 7 | 28 | m03 (Empress) with Cups and Pentacles; written by a helper, read by the lead |
| 8 | 28 | m03 (Empress) with Swords and Wands; written by the lead, read by a helper |
| 9 | 28 | m04 (Emperor) with Cups and Pentacles; written by a helper, read by the lead |
| 10 | 28 | m04 (Emperor) with Swords and Wands; written by the lead, read by a helper |
| 11 | 28 | m05 (Hierophant) with Cups and Pentacles; written by the lead, read by a helper |
| 12 | 28 | m05 (Hierophant) with Swords and Wands; written by a helper, read by the lead |
| 13 | 28 | m06 (Lovers) with Cups and Pentacles; written by the lead, read by a helper |
| 14 | 28 | m06 (Lovers) with Swords and Wands; written by a helper, read by the lead |
| 15 | 28 | m07 (Chariot) with Cups and Pentacles; written by the lead, read by a helper |
| 16 | 28 | m07 (Chariot) with Swords and Wands; Swords written in an earlier run and read by the lead, Wands written by the lead and read by a helper |
| 17 | 28 | m08 (Strength) with Cups and Pentacles; written in an earlier run, read by a helper |
| 18 | 28 | m08 (Strength) with Swords and Wands; written by a helper, read by the lead |
| 19 | 28 | m09 (Hermit) with Cups and Pentacles; Cups 1-8 written in an earlier run, the rest by the lead; all read by a helper |
| 20 | 28 | m09 (Hermit) with Swords and Wands; written by a helper, read by the lead |
| 21 | 28 | m10 (Wheel of Fortune) with Cups and Pentacles; written by the lead, read by a helper |
| 22 | 28 | m10 (Wheel of Fortune) with Swords and Wands; written by a helper, read by the lead |
| 23 | 28 | m11 (Justice) with Cups and Pentacles; written by the lead, read by a helper |
| 24 | 28 | m11 (Justice) with Swords and Wands; written by a helper, read by the lead |
| 25 | 28 | m12 (Hanged Man) with Cups and Pentacles; written by the lead, read by a helper |
| 26 | 28 | m12 (Hanged Man) with Swords and Wands; written by a helper, read by the lead |
| 27 | 28 | m13 (Death) with Cups and Pentacles; written by the lead, read by a helper |
| 28 | 28 | m13 (Death) with Swords and Wands; written by a helper, read by the lead |
| 29 | 28 | m14 (Temperance) with Cups and Pentacles; written by the lead, read by a helper |
| 30 | 28 | m14 swords and wands; lead read varied "Nem X nem Y" reversal openers |
| 31 | 28 | m15 cups and pents; review cut pet words (fissura, corrente, puxão, amarra) and gendered "ser necessário" |
| 32 | 28 | m15 swords and wands; lead read fixed one gendered adjective (farto) |
| 33 | 28 | m16 cups and pents; review swapped generic Tower words for the concrete event and fixed gendered participles |
| 34 | 28 | m16 swords and wands; lead read accepted, helper renamed one title that duplicated an m10 title |
| 35 | 28 | m17 cups and pents; review cut overused esperança in reversals and varied repeated openers |
| 36 | 28 | m17 swords and wands; lead read accepted, helper cut overused esperança |
| 37 | 28 | m18 cups and pents; earlier-run drafts read by the lead, fixed gendered 'ser usado/levado' and 'ligação' calques |
| 38 | 28 | m18 swords and wands; earlier-run drafts read by a helper, fixed gendered nouns (o chefe, um freelancer) and calques |
| 39 | 28 | m19 cups and pents; written by a helper, read by another helper; reverted needless local swaps, fixed gendered 'ajudado', 'necessário' |
| 40 | 28 | m19 swords and wands; earlier-run drafts plus 8 by a helper, all read by the lead; fixed gendered 'seja honesto', 'de professor', 'despercebido' |
| 41 | 28 | m20 cups and pents; written by the lead, read by a helper; fixed reader-gendered plurals and roles, cut overused chamado |
| 42 | 28 | m20 swords and wands; written by a helper, read by another helper; reverted localised months, fixed two calques |
| 43 | 28 | m21 (World) with cups and pents; lead wrote, helper read: fixed gendered agreement with você (se sente inteiro, ser notado, role nouns), a repeated stock pattern, calques |
| 44 | 28 | m21 (World) with swords and wands; helper wrote, another helper read: four one-off fixes (literal phrasing, Eros capitalised); cleanest batch so far |
| 45 | 21 | cups01 (Ace of Cups) with cups and pents 01-08; lead wrote, helper read: fixed plurals presuming gender (juntos, vocês dois), Si-mesmo for Self, a few literal phrasings |
| 46 | 20 | cups01 with pents 09-14 and swords; lead wrote, helper read: fixed plurals presuming gender, a role noun, two meaning slips (word order, chess sense) |
| 47 | 20 | cups02 (Two of Cups) with cups and pents 01-08; lead wrote, fresh helper read: fixed masculine plurals for reader and partner, calques and dangling pronouns, small meaning slips (neighbour vs neighbourhood) |
| 48 | 20 | cups02 with pents 09-14 and swords; helper wrote, another helper read: removed small additions padding short lines, fixed three meaning slips (trusted vs confident, a lost partner) |
| 49 | 19 | cups03 (Three of Cups) with cups and pents 01-08; lead wrote, helper read: fixed forms presuming the reader's gender (curso de gestantes, culpadas), unclear pronouns, two meaning slips |
| 50 | 20 | cups03 + pents09-14, swords; review fixed a static-caravan adaptation (trailer), 'no lugar' for 'instead', two awkward lines |
| 51 | 19 | cups04 (Four of Cups) with cups and pents 01-09; lead wrote, helper read: smoothed calques, fixed three reader-gender slips (esvaziado, morarem juntos), two meaning slips |
| 52 | 19 | cups04 + pents10-14, swords; review fixed 'apagamento' for flatness (now desânimo/apatia), a few gendered agreements, calques |
| 53 | 18 | cups05 + cups06-14, pents01-09; review fixed gendered agreement via group plurals, grammar slips, a few unnatural phrasings |
| 54 | 19 | cups05 + pents10-14, swords; lead's review read found the helper's drafts clean, fixed a calque (se achatam), quote marks and one stiff Jungian line |
| 55 | 17 | cups06 + cups07-14, pents01-09; review fixed reader-inclusive masculine plurals, one keyword meaning, one repetition |
| 56 | 19 | cups06 + pents10-14, swords; review kept the adaptations, fixed two gendered phrasings, agreement and an ambiguous line |
| 57 | 16 | cups07 + cups08-14, pents01-09; review fixed calques (two titles and a keyword), two agreement slips, one awkward line |
| 58 | 19 | cups07 + pents10-14, swords; review fixed a gendered gloss, two calques, one grammar slip |
| 59 | 16 | cups08 + cups09-14, pents01-10; review fixed reader-inclusive masculine plurals and nouns, awkward phrasing |
| 60 | 18 | cups08 with pents11-14 and swords01-14 (helper-written); review fixed a role noun for the reader (fiador), a Portuguese-class adaptation (now Spanish, Madrid), calques in titles |
| 61 | 16 | cups09 with cups10-14 and pents01-11; review fixed wrong-sense keywords, regência slips, BR adaptations (financiamento estudantil) |
| 62 | 17 | cups09 with pents12-14 and swords01-14; review fixed reader-gender slips (juntos, alimentado), regência, an ambiguous landlord/tenant phrase |
| 63 | 18 | cups10 with cups11-14 and pents01-14 (helper-written); review fixed reader-inclusive 'dois', an adoption adaptation (Vara da Infância), an ambiguous title |
| 64 | 14 | cups10 with swords01-14; review fixed one reader-gender slip (acostumado) and a dangling participle |
| 65 | 17 | cups11 with cups12-14 and pents01-14 (helper-written, lead reviewed); review fixed single quotes, a reader-inclusive 'nenhum de vocês', a calque |
| 66 | 14 | cups11 with swords01-14; review fixed reader-gender role nouns, calques for 'lie awake' and 'letterbox', mixed imperatives |
| 67 | 16 | cups12 with cups13-14 and pents01-14; review fixed plural imperatives back to você, calques, reader-gender slips, a banned word (jornadas) |
| 68 | 14 | cups12 with swords01-14 (drafted by an earlier run, read by the lead); review fixed a validator-caught gendered participle, calques ('ligação' for connection, 'feita carne'), a doubled 'desculpas' |
| 69 | 15 | cups13 with cups14 and pents01-14 (first 6 drafted by an earlier run and read by the lead, 9 lead-written and read by a helper); review fixed reader-gender slips (sozinho, necessário, seja voluntário, mais caloroso), a calque title, plural imperatives, an ambiguous 'inquilina idosa de oito anos' |
| 70 | 14 | cups13 with swords01-14 (helper-written, lead reviewed); review fixed single quotes back to double, two reader-gender slips (admirada, alguém bom), 'à distância' |
| 71 | 14 | cups14 with pents01-14 (lead-written, helper reviewed); review fixed calques and stiff phrasing, a title that made the horse calm instead of the rider; the lead's own pass caught reader-gender slips (promovido, cheio de, preocupado) and converted pounds to reais |
| 72 | 14 | cups14 with swords01-14 (helper-written, lead reviewed); review found nothing to change, the helper's own pass had already cleared reader-gender slips |
| 73 | 13 | pents01 with pents02-14 (lead-written, helper reviewed); review fixed a reader-gender participle (ser pago), a calque, a repetition, a grammar slip and one meaning drift |
| 74 | 14 | swords01-14 with pents01 (helper-written, lead reviewed); review fixed one awkward idiom, an unclear phrase and one reflexive that read oddly; the helper's own pass caught reader-gender slips (sozinho, desligado, cauteloso) |
| 75 | 12 | pents02 with pents03-14 (lead-written, helper reviewed); review fixed mostly calques (estação magra, o presente dela, põe você no chão), a keyword meaning, an ambiguous 'balanço' and a partner gendered male |
| 76 | 21 | pents03 with pents04-14, pents04 with pents05-14 (helper-written, lead reviewed); review found nothing to change; the helper's own pass caught reader-gender slips (preparado) and gave unnamed colleagues and partners neutral forms |
| 77 | 24 | pents05-07 with later pents (lead-written, helper reviewed); review fixed 'vocês' and plural agreement where only the reader was meant, calques (aluguel volta, sulco), repeated 'o seu par', a child given a gender the English lacks |
| 78 | 21 | pents08-13 with later pents (helper-written, lead reviewed); review fixed a teenager and a youngest child given a gender the English lacks; the helper adapted local details (pastelaria for the chip shop, português for English at home) and kept role nouns off the reader |
| 79 | 13 | swords01 with swords02-14 (lead-written, helper reviewed); review fixed unnatural wording (a cadeira mais nova, perder a pose), two meaning slips (rescuing, retired) and 'uma amizade' used for a single friend |
| 80 | 13 | swords01 with pents02-14 (helper-written, lead reviewed); review found nothing to change; the helper moved UK institutions to Brazilian ones (prefeitura, núcleo de assistência jurídica) and kept unnamed partners, tutors and flatmates neutral |
| 81 | 12 | swords02 with swords03-14 (lead-written, helper reviewed); review fixed mostly reader-inclusive plurals (juntos, os dois, prontos), a repeated 'o seu par' for unspecified partners, a role noun for the reader and the trickster gloss |
| 82 | 13 | swords02 with pents02-14 (helper-written, lead reviewed); review found nothing to change; the helper wrote unspecified co-parents, partners and a teenager without gender and caught a repeated title against m19-pents09 |
| 83 | 11 | swords03 with swords04-14 (lead-written, helper reviewed); review mostly put back English names and places the draft had localised (the same was then fixed in 81 and 85), gave unnamed colleagues and helpers neutral forms, and fixed a few calques (sit with) |
| 84 | 13 | swords03 with pents02-14 (helper-written, lead reviewed); review found nothing to change; the helper kept English names and places, converted named sums to reais and wrote unnamed mentors and coordinators without gender |
| 85 | 10 | swords04 with swords05-14 (lead-written, helper reviewed); review fixed mostly 'o seu par' for partners the English leaves ungendered, 'juntos' including the reader, a role noun and a pronoun for the reader, and 'early nights' read as short nights |
| 86 | 9 | swords05 with swords06-14 (lead-written, helper reviewed); review fixed plural imperatives and an adjective that included or gendered the reader, a stiff title, and two calques (replay, como pessoas) |
| 87 | 13 | swords04 pents pairs; helper draft, lead review: no changes |
| 88 | 13 | swords05 pents pairs; helper draft, lead review: manager made gender-neutral (a gerência) |
| 89 | 8 | swords06 with swords07-14 (lead-written, helper reviewed); review fixed mostly gender (neighbours and colleagues the English leaves open, 'juntos' with the reader, 'grown men'), clumsy 'sem comprar/sem escrever' constructions and one meaning slip (retiring, not retired) |
| 90 | 13 | swords07, swords08 swords pairs; lead draft, helper review: 17 fixes, mostly plurals or agreement that included the reader |
| 91 | 13 | swords06 pents pairs; helper draft, lead review: one plural imperative made singular |
| 92 | 13 | swords07 pents pairs; helper draft, lead review: one title made gender-neutral |
| 93 | 9 | swords09, swords10 swords pairs; lead draft, helper review: 11 fixes, mostly third parties given a gender the English leaves open |
| 94 | 13 | swords08 pents pairs; helper draft, lead review: 2 fixes (a colleague left without gender, one plural imperative) |
| 95 | 6 | swords11-swords13 swords pairs; lead draft, helper review: 11 fixes, mostly third parties given a gender |
| 96 | 13 | swords09 pents pairs; helper draft, lead review: 1 small fix |
| 97 | 13 | swords10 pents pairs; lead draft, helper review: 14 fixes, mostly third parties made gender-neutral |
| 98 | 13 | swords11 pents pairs; draft from the previous run, lead review: 2 fixes (a banned "abraçar" form the validator missed, a third party made gender-neutral) |
| 99 | 13 | swords12 pents pairs; drafts from the previous run finished by the lead, helper review: 21 fixes, mostly third parties made gender-neutral and plurals that included the reader |
| 100 | 13 | swords13 pents pairs; drafts from the previous run finished by the lead, helper review: 21 fixes, mostly third parties made gender-neutral and plurals that included the reader |
| 101 | 13 | swords14 pents pairs; helper draft, lead review: 2 fixes (a solicitor's letter read as a lawsuit, one garbled closing clause) |
| 102 | 14 | wands01 cups pairs; lead draft, helper review: 39 fixes, mostly stiff or calqued phrasing and plural imperatives mixed with você |
| 103 | 14 | wands01 pents pairs; helper draft, lead review: 3 fixes (masculine plurals that included the reader, a colleague made gender-neutral) |
| 104 | 14 | wands01 swords pairs; helper draft, lead review: 13 fixes, mostly gendered third parties (guests, siblings, volunteers) made neutral, one 'cada irmã' that gendered the reader |
| 105 | 13 | wands01 wands pairs; lead draft, helper review: 25 fixes, mostly forms that gendered or included the reader (os dois lados, plural imperatives), plus stiff reflexives |
| 106 | 14 | wands02 cups pairs; helper draft, lead review: 5 fixes, a child turned 'quem ela criou' made natural, a stray 'maior do que si', one clumsy aside |
| 107 | 14 | wands02 pents pairs; lead draft, helper review: 21 fixes, mostly feminine plurals used for a mixed pair, a few meaning drifts and stiff phrasings |
| 108 | 12 | wands02 swords pairs; helper draft, lead review: 9 fixes, a pound sum not converted at 5x, masculine plurals for friends and colleagues made neutral |
| 109 | 12 | wands02-wands03..14; lead drafted, helper reviewed: 12 fixes (calques, gendered agreement, 'Admitir isso para si') |
| 110 | 14 | wands03-cups; helper drafted, lead reviewed: no changes needed (neutral siblings/twins phrasing kept) |
| 111 | 14 | wands03-pents; lead drafted, helper reviewed: 10 fixes (children of unknown gender as 'crianças', reader gendered in the English, awkward clauses) |
| 112 | 14 | wands03-swords; lead drafted, helper reviewed: 18 fixes (masculine generics for gender-open people, reader gendered, a plural imperative) |
| 113 | 11 | wands03-wands04..14; helper drafted, lead reviewed: 1 fix (a calque) |
| 114 | 14 | wands04-cups; lead drafted, helper reviewed: 29 fixes (masculine generics for gender-open people, groups including the reader, plural imperatives, 'Dê a si') |
| 115 | 14 | wands04-pents; lead drafted, helper reviewed: 11 fixes (third parties gendered or misread, unclear wording, plural 'jornadas') |
| 116 | 14 | wands04-swords; helper drafted, lead reviewed: 1 fix (participation mystique left in Latin form) |
| 117 | 10 | wands04-wands05..14; lead drafted, helper reviewed: 23 fixes (calques, masculine generics for gender-open people, 'admitir para si') |
| 118 | 14 | wands05-cups; lead drafted, helper reviewed: 22 fixes (third parties gendered, reader gendered in titles/keywords, a plural imperative) |
| 119 | 14 | wands05 pents pairs; lead draft, helper review: 19 fixes, mostly masculine generics for groups (adults, cousins, partners) and two reader-gendered phrases |
| 120 | 14 | wands05 swords pairs; helper draft, lead review: 4 fixes, masculine generics (a stranger, older pupils, strangers, 'os outros'); UK settings adapted (Porto→Berlin, netball→volleyball, cricket→street football, fete→quermesse) |
| 121 | 11 | wands02 swords10/14 (missed in batch 108) and wands05 wands pairs; lead draft, helper review: 28 fixes, mostly plural imperatives to a sibling or partner and masculine generics (producer, guests, apprentices, colleagues) |
| 122 | 14 | wands06 cups pairs; helper draft, lead review: 6 fixes, masculine generics (buyer, deaf club, teachers' conference) and one gendered 'pequeno' |
| 123 | 14 | wands06 pents pairs; lead draft, helper review: 12 fixes, plural imperatives and mixed pairs in masculine plural, two calqued titles |
| 124 | 14 | wands06 swords pairs; lead drafted, helper reviewed: 24 fixes (missing subjects and 'aquilo de que' grammar, two meaning slips, calques like 'corta através', missing quotes) |
| 125 | 8 | wands06-wands07..14; helper drafted, lead reviewed: 6 fixes (a gendered participle, masculine generics for partners and volunteers, two stiff phrasings) |
| 126 | 14 | wands07-cups; lead drafted, helper reviewed: 10 fixes (a reader-gendered title, an unnamed manager made masculine, calques, dropped quotes) |
| 127 | 14 | wands07-pents; helper drafted, lead reviewed: 1 fix (a plural 'vocês' clause for the reader and a rival); a pound sum converted at 5x, trams as VLT, cricket club as amateur football |
| 128 | 14 | wands07-swords; lead drafted, helper reviewed: 15 fixes (calques like 'ombros frios' and 'segurar a linha', word-meaning drift, small grammar slips); pound sums at 5x, HMRC as the Receita Federal |
| 129 | 14 | wands07-wands08..14 and wands08-cups01..07; helper drafted, lead reviewed: 3 fixes (participation mystique left untranslated, a missing object, a masculine generic for coaches); netball as vôlei, allotment as horta comunitária |
| 130 | 14 | wands08-cups08..14 and wands08-pents01..07; lead drafted, helper reviewed: 8 fixes (two participles agreeing with você, three unclear or wrong meanings, two calques, a missing subject) |
| 131 | 14 | wands08-pents08..14 and wands08-swords01..07; lead drafted, helper reviewed: 6 fixes (unclear references, a masculine generic, a calqued 'depois' construction, a wrong word for a tax follow-up) |
| 132 | 13 | wands08-swords08..14 and wands08-wands09..14; helper drafted, lead reviewed: 1 fix (Glasgow kept, not swapped for Recife). Note: wands08-wands11 adapts Portuguese lessons for a Porto wedding to Italian lessons for Bologna, since learning Portuguese means nothing to a Brazilian reader |
| 133 | 14 | wands09-cups01..14; lead drafted, helper reviewed: 5 fixes (broken sentences with dangling gerunds, one verb agreement, one meaning drift) |
| 134 | 14 | wands09-pents01..14; lead drafted, helper reviewed: 30 fixes (masculine generics for mixed or unknown groups, Si-mesmo changed to Self, calques and stiff phrasing) |
| 135 | 14 | wands09-swords01..14; lead drafted, helper reviewed: 9 fixes (pt.md form of the night sea journey, one reader-gendered word, a few stiff phrasings) |
| 136 | 14 | wands09-wands10..14 and wands10-cups01..09; lead drafted, helper reviewed: 52 fixes (gendered words for the reader and masculine generics for unknown people, European forms such as senhorio and depósito for a rental deposit, a few word choices) |
| 137 | 14 | wands10-cups10..14 and wands10-pents01..09; helper drafted, lead reviewed: 11 fixes (masculine generics for unknown or mixed people, one stiff verb). Note: wands10-cups13 keeps participation mystique in French with its gloss; pents01 turns a £12,000 inheritance into sessenta mil reais |
| 138 | 14 | wands10-pents10..14 and wands10-swords01..09; lead drafted, helper reviewed: 29 fixes (stiff or calqued phrasing, plural imperatives with no couple addressed, one participle agreeing with the reader) |
| 139 | 14 | wands10-swords10..14, wands10-wands11..14 and wands11-cups01..05; helper drafted, lead reviewed: no fixes needed (the drafter had already neutralised a mixed pair of mechanics and an unspecified first baby) |
| 140 | 14 | wands11-cups06..14 and wands11-pents01..05; lead drafted, helper reviewed: 42 fixes (stiff or calqued wording, a few masculine generics, 'ansiosa' read as anxious). Note: wands11-cups07 turns houses in Portugal and Portuguese lessons into Rome and Italian lessons |
| 141 | 14 | wands11-pents06..14 and wands11-swords01..05; lead drafted, helper reviewed: 41 fixes (stiff or ambiguous phrasing, a few words agreeing with the reader, an accountant given a gender). Note: wands11-pents11 turns Portuguese study into Italian study |
| 142 | 14 | wands11-swords06..14, wands11-wands12..14 and wands12-cups01..02; helper drafted, lead reviewed: 3 fixes (two masculine generics, a title that named a role differently from the summary). Note: miles become km, August loses 'summer', a British council becomes a câmara municipal |
| 143 | 14 | wands12 cups03–14, pents01–02; lead drafted, helper reviewed, 31 fixes (mostly calqued phrasing; pents01 £15,000 as setenta e cinco mil reais) |
| 144 | 14 | wands12 pents03–14, swords01–02; lead drafted, helper reviewed, 19 fixes (mostly awkward phrasing; pents04 £20,000 as cem mil reais) |
| 145 | 14 | wands12 swords03–14, wands13, wands14; helper drafted, lead reviewed, 7 fixes (masculine generics, landlord as a imobiliária/administradora; swords09 £400 as dois mil reais) |
| 146 | 14 | wands13 cups01–14; lead drafted, helper reviewed, 36 fixes (mostly calqued or stiff wording, e.g. Cortejo to Galanteio) |
| 147 | 14 | wands13 pents01–14; lead drafted, helper reviewed, 25 fixes (mostly stiff or calqued phrasing; estranhos to gente desconhecida) |
| 148 | 14 | wands13 swords01–14; lead drafted, helper reviewed (same helper as 147), 28 fixes (mostly calques; two titles changed) |
| 149 | 14 | wands13-wands14 and wands14-cups01–13; lead drafted in an earlier run, helper reviewed: 64 fixes (mostly calques such as 'A direção é' for 'The direction is', a few masculine generics, 'a peça' for playfulness) |
| 150 | 14 | wands14-cups14 and wands14-pents01–13; lead drafted, helper reviewed: 52 fixes (mostly calques such as 'cordinhas presas', 'fazer falta' misused for being needed, a few words agreeing with the reader). Note: pents01 £80,000 as quatrocentos mil reais |
| 151 | 15 | wands14-pents14 and wands14-swords01–14; helper drafted, lead reviewed: 6 fixes (an English loanword, an unclear pronoun, a masculine generic, a calque). Note: British councils and societies as prefeitura, Câmara de Vereadores, cooperativa de crédito |

The pt pass finished with batch 151 (16/12/2026): all 3,003 combo files carry `pt` and pass `validate_combos.py --require-pt`.

What the review reads fixed most often in the pt drafts (lead and helpers alike):

- **Stock openers.** "Existe o risco de" / "corre o risco de" opening nearly every negative (40+ per batch at first), and "O presente é … A sombra é …" closing most jungian layers. Varied by hand; later drafts avoid them up front.
- **Gendered address.** Adjectives and participles agreeing with você slip in ("cansado", "sozinho", "pronto", "ser levado", "fica sentado") and, harder to spot, in keywords and titles ("o novato", "o vencedor"). The validator catches the common patterns; the read catches the rest.
- **Repeated reversal wording.** "A voz interior está abafada", "emperrou", "bloqueado", "saber quieto" across a whole batch with one major fixed. Varied.
- **Translationese and drift.** Calques ("ligação" for connection), garbled idioms, and a few meaning slips ("early train" read as "último ônibus"). Rewritten from the English meaning.
- **Adapted places.** One helper swapped British places for Brazilian ones; reverted, since pt.md keeps concrete examples unless they make no sense in Brazil. (Happened again in batch 132: Recife reverted to Glasgow.)
- **Masculine generics for groups.** "Voluntários", "vizinhos", "funcionários", "os dois" for mixed or unknown people, and "Si-mesmo" where the files use "Self" (batches 134 and 135). Rewritten as "a equipe", "a vizinhança", "quem…" and so on.
- **Stiff wording and broken joins (batches 136–151).** Calques and stiff phrasing ("Cortejo" for courting, "Tenha a conversa", "se assenta", "Dê a si"), plus sentences garbled where a draft was pieced together. Smaller groups: reader-gendered words hidden in reversals ("sem ser visto", "você mesmo"), "proprietário" for an unknown landlord (now "a imobiliária"), and named £ sums not yet in reais (about ×5).
