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
| 25 | 16 | m19-cups02 … m19-pents04 (new prompt, combos-format 8d9cc3f; see "qwen pass 2" below) |

Not reviewed (by claude, not qwen, outside this pass): `cups12-swords14`, `m00-cups01`, `wands10-pents04` (the reference samples).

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

