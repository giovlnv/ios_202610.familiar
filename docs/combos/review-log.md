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
| qwen pass 1 | see below | claude | first review of the qwen files present on 10/12/2026 |

### qwen pass 1 (10/12/2026)

