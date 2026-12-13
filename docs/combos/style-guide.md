# combos: writing style guide

How to write one card combination (both orders of a pair). Applies to Claude and to the Kaggle LLM alike. The samples in `combos/` follow it; read `combos/m19-m21.json` before writing anything.

All text is original. The idea came from another app's combinations collection; nothing from it is used, not even as a reference while writing.

## voice

Take the voice of the card studies (`src/card-study/*.json`):

- **Plain and warm.** Short sentences, everyday words. "Let go of what is over", not "release that which no longer serves you".
- **Concrete.** Name the thing it could be in a life: a job, a partner, money, a habit, a project, a body that is tired. At least one concrete example per summary.
- **Second person, present tense.** "You already sensed something." Advice is in the imperative.
- **Honest about difficulty.** The cards are not all good news, and the reading says so without drama. No fear, no doom, no guarantees.
- **No hedging filler.** No "may perhaps suggest that you might". Say it once, clearly.
- British spelling, as in the studies (centre, colour, recognise).

## grammar, spelling and punctuation

Every text must be correct English: grammar, spelling and punctuation, in one spelling variant throughout.

- **British spelling**, matching the card studies: colour, centre, grey, recognise, realise, judgement, defence, armour, towards, fulfil. Never mix in American forms (color, center, gray, realize, judgment, toward).
- Sentences start with a capital letter and end with a full stop (or a question mark). Titles and keywords start with a capital and have no full stop.
- Straight apostrophes and quotes (`'`, `"`), one space after punctuation, none before it.
- Commas and semicolons join clauses properly: a semicolon needs a full clause on both sides; no comma splices.
- `a` / `an` by sound (an hour, a useful step), subject and verb agree, pronouns match their nouns.

The validator catches the cheap mistakes: doubled words, lowercase sentence starts, missing final punctuation, stray or doubled punctuation, spacing, unbalanced brackets or quotes, curly apostrophes, common American spellings and obvious a/an slips. Everything else is for the review pass.

## order: card 1 is the ground, card 2 is where it goes

Read every pair as a sentence: **card 1, and so card 2.**

- **Card 1 is the ground:** what is already there, the root, the cause, the state you start in.
- **Card 2 is the direction:** what it turns into, what it calls for, where it leads if nothing changes.

So Death → Tower is an ending refused until it breaks; Tower → Death is a sudden break that then has to be accepted. Same cards, different story. The test: if you swap the summaries of the two orders and they still read fine, they are not different enough. Rewrite one.

When a major meets a minor, the major sets the theme and the minor shows where it lands in daily life, in either position. Position still decides which comes first in time.

## layers and lengths

Lengths are in words; the validator enforces them. They are sized for one phone screen per layer: long enough to say something specific, short enough that a reading of the whole pair is a minute, not an essay. A reading is ~250–320 words in total.

| layer | length | what it does |
|---|---|---|
| `title` | 2–6 words | The pair as a phrase. A name for the dynamic, not the two card names. "Joy that closes the circle". |
| `keywords` | 3–5 items, ≤ 6 words each | Like the study's symbol keywords: short noun phrases, capitalised first word, no full stop. At least one keyword must only make sense for this order. |
| `summary` | 2–3 sentences, 30–70 words | What happens: card 1, how it moves into card 2, and what that looks like in a life. Three sentences is the norm: the ground, the movement, the result. |
| `negative` | 1–2 sentences, 15–45 words | The caution: how this order goes wrong, or the risk it carries. Specific, not "be careful". |
| `advice` | 1–2 sentences, 12–40 words | What to do. Imperative, practical, doable this week. |
| `reversed.first` | 1–3 sentences, 15–45 words | Card 1 reversed, card 2 upright. |
| `reversed.second` | 1–3 sentences, 15–45 words | Card 1 upright, card 2 reversed. |
| `reversed.both` | 1–3 sentences, 15–45 words | Both reversed. |
| `jungian` | 2–4 sentences, 45–90 words | One or two named Jungian ideas, applied to this pair. |

Why these numbers: the study's summary is three short sentences, so the combo summary stays at that size; caution and advice are one thought each, so one or two sentences; the reversals are three variants of the same idea and would bloat the reading if each were a paragraph; the jungian layer needs room for one concept and one concrete example, so it is the longest.

## reversals

A reversed card is not its opposite. Use one of these readings for the reversed card, chosen from its study's `challenge` plane:

- **blocked:** the energy is there but stuck or held back (Tower reversed: the crack is felt inside, nothing visible changes yet);
- **turned inward:** it happens privately instead of in the world;
- **too much or too little:** the card's quality in excess or missing (Sun reversed: joy that is thin or forced);
- **delayed:** not yet.

Rules:

- Each of the three variants says what changes **for this pair**, not what the reversed card means in general.
- `both` is not double bad news. Two reversed cards often mean the whole thing is stalled or kept private; say what would unstick it.
- Keep the same order logic: in `first`, the ground is what is off; in `second`, the direction is.

## jungian

The study planes already carry a Jungian reading of each card. The combo layer applies it to the meeting of the two.

- Name **one or two** concepts and use them: Self, ego, persona, shadow, anima/animus, puer/senex, divine child, trickster, Great Mother, the hero, individuation, inflation, enantiodromia, the transcendent function, the four functions (thinking, feeling, sensation, intuition), introversion of libido, nigredo/albedo/rubedo, the mandala.
- Also allowed (added 13/12/2026), always with a short gloss at first use and only where the pair is about it: temenos (a protected space set apart, where inner change can happen), metanoia (a change of mind that turns a whole life round), coniunctio (the alchemists' union of opposites, which makes something neither side was alone), prima materia (the alchemists' raw starting stuff, dull and overlooked), opus (the alchemists' long work, which changes the worker as much as the material), participation mystique (an unconscious merging with a person or group, so that their feelings pass for your own; only where that merging is what the reading is about). No "Jung used/borrowed the word…": give the gloss in your own words.
- Say **what it looks like here**: whose shadow, which content, what the person does. "The shadow is the fear that without the load you would not know who you are" is fine. "This invites shadow work" is not.
- One sentence for the gift and one for the shadow side is a good default.
- Explain any term the first time, in a few words ("the persona, the public face").
- Do not lecture on Jung or quote him; no "As Jung said".

## banned

The validator rejects these (case-insensitive). The point is to avoid the generic spiritual-app voice.

- Punctuation: em dash (—), exclamation marks.
- Words: embrace, delve, tapestry, testament to, navigate/navigating, unlock, unleash, empower, realm, beacon, harness, transformative, synergy, vibration, manifest, energies, profound, deeply, journey, self-discovery.
- Phrases: the universe is / wants, everything happens for a reason, meant to be, divine timing, powerful energy, shadow work, it is important to, remember that, ultimately, in conclusion, a reminder, serves as.
- Framing: "not just X", "isn't just", "it's not about X, it's about Y", and talking about the cards instead of the situation ("this combination", "these cards", "this pairing").

Also avoid, though the validator cannot catch them: predictions with dates, health or legal verdicts, telling someone to leave a partner or a job, pet names ("dear one"), questions to the reader in every layer, the same opener in every layer ("This pair...").

## using the study JSONs as input

For each card, read from `src/card-study/<id>.json` (English side only):

- `summary`: the card's core in three sentences. Start here.
- `planes[id=challenge]`: the card's difficult side. Main source for `negative` and for the reversals.
- `planes[id=advice]`: source for `advice`, but combine; do not copy a bullet.
- the other planes (`emotional`, `material`, `relational`...): pick the one or two where the cards meet most clearly and build the summary's concrete example from them.
- `symbols`: good material for the jungian layer and for keywords (the child on the horse, the falling crown).
- `intro`: the scene, for orientation only.

Never paste a study bullet or line as is. The combo must say something neither study says alone.

## checklist before saving

1. Both orders are present and their summaries tell different stories.
2. Every layer fits its length; the validator passes.
3. Grammar, spelling and punctuation are correct and consistently British.
4. At least one concrete life example in each summary.
5. Each reversal says what changes for this pair.
6. Jungian names a concept and says what it looks like here.
7. No banned words, no talking about "the cards".

## added 30/11/2026 (after the kaggle test batch)
- Name only the two cards of the pair. Mentioning any other card (even as a comparison) fails validation.
- Vary the first words of every summary. Openings like "You have built…" or "You have been…" are overused; the runner rejects a summary opening already used eight times across the qwen files (5,500+ summaries).
- "journey" stays banned, except Jung's own term "night sea journey".
