# combos: Brazilian Portuguese

Where the Portuguese lives and how to write it. The English `style-guide.md` still applies (voice, order logic, layers); this page covers what changes in Portuguese. Reference translation: `combos/m00-m01.json`.

## decision: inline `pt` next to `en`

Every text in `combos/<a>-<b>.json` is `{ "en": "...", "pt": "..." }`, and keywords are `{ "en": [...], "pt": [...] }`. There is no parallel `combos/pt/` set.

Why:
- It is the shape the schema, `src/combos.ts` (`T`, `tx`) and the card studies already use. `pt` was optional from the start, so adding it is not a breaking change. Older app builds ignore it and `scripts/pack_combos.mjs` packs it as is.
- When the app shows combos in Portuguese, `tx(text, lang)` already prefers `pt` and falls back to `en` text by text. Pairs that aren't translated yet (minors, later) keep working in English with no extra lookup.
- One file per pair keeps en and pt reviewed and diffed together, and a pair can never ship with a pt file that is missing or out of date.

Cost: zip size (~4 MB English only, ~8.5 MB with all of Portuguese, see `format.md`). The booklet on `main` (`combos.tsx`) already reads through `tx(x, uiLang())`. It shows the "Por enquanto, só em inglês" note only when a reading has no `pt`. So Portuguese goes live as soon as a zip packed from these files is published, with no app change. Publishing that zip is a separate, deliberate step.

Workflow: write `<a>-<b>.pt.json` (plain strings, same layout as one reading, both orders), then `python3 scripts/combos_pt_merge.py <dir>` adds the `pt` fields. It only writes a file that passes `python3 scripts/validate_combos.py --require-pt`.

## voice

- **Brazilian Portuguese**, natural and spoken-plain, like the card studies' `pt` side (`src/card-study/*.json`) and `src/i18n-pt.ts`. Translate the meaning, not the words: "Let the tools teach you what instinct cannot" is "Deixe que as ferramentas ensinem o que o instinto não alcança", not a word-for-word copy.
- **Você**, never tu/teu/contigo. Advice in the imperative with the você form: "Escolha", "Deixe", "Faça", "Peça".
- No "jornada" crutch, as with "journey" in English: say what actually happens (o caminho, a travessia, a mudança, or nothing at all). Same for "energia" as filler.
- Titles are translated with the same spirit, not word for word: short, concrete, a small scene ("The expert puts down the wand" → "O especialista larga o bastão").
- Present tense, short sentences. Keep the English sentence count for each layer (the validator uses the same sentence limits); merging two short sentences or splitting a long one is fine inside those limits.
- Symbols as the card studies name them in `pt` (the Magician's wand is "bastão", the Fool's bundle "trouxa"); check `symbols[].title.pt` in `src/card-study/<id>.json`.
- Concrete examples stay concrete, adapted only when the English one makes no sense in Brazil (pounds become reais only if a currency is named; "allotment" can become "horta").
- Brazilian spelling after the 1990 reform: ideia, heroico, voo, frequente, fato, ação, atual, objetivo, contato, equipe. No European forms (facto, acção, equipa, registo, ecrã, telemóvel).
- Straight quotes ('' and ""), no em dash (use a colon, comma or a new sentence), no exclamation marks, no emojis.

## gender-neutral address

The reader has no grammatical gender, and is never "ele" or "ela" (nor "o consulente/a consulente"): talk to "você", or talk about the situation. Never use an adjective or participle that agrees with "você":

| avoid | use |
|---|---|
| você está cansado/a | o cansaço pesa; você sente cansaço |
| você fica sozinho/a | você fica sem companhia; por conta própria |
| você está pronto/a | chegou a hora de; você tem o que precisa |
| você está preso/a | algo prende você; você não sai do lugar |
| seja honesto/a consigo | fale com honestidade consigo |
| obrigado/a a | precisa, tem de |

Nouns for people in general are fine when they are not the reader ("um engenheiro experiente", "uma amiga"); prefer "pessoa", "alguém", "quem" when it reads naturally. Do not use the app's `{a|o|e}` variants: combo text is not run through `tr()`. The validator flags the common patterns ("você está cansado") but not all; read for it.

## card names

The majors are the Arcanos Maiores (minors: Arcanos Menores). Names exactly as the app shows them (`PT_MAJOR` in `src/decks.ts`), with the article contracted as Portuguese needs: O Louco, O Mago, A Sacerdotisa, A Imperatriz, O Imperador, O Hierofante, Os Enamorados, O Carro, A Força, O Eremita, A Roda da Fortuna, A Justiça, O Enforcado, A Morte, A Temperança, O Diabo, A Torre, A Estrela, A Lua, O Sol, O Julgamento, O Mundo ("do Louco", "na Torre", "pela Morte", "à Estrela"). Mid-sentence the article is lowercase ("e a Torre", "mas o Diabo"); the validator checks. Minors: Ás, Dois … Dez, Valete, Cavaleiro, Rainha, Rei de Paus, Copas, Espadas, Ouros.

When the English names a card, the Portuguese names it too (the validator checks). Capitalise the name only for the card: "a Morte pede" (card), "a morte de um projeto" (word). Not: O Mágico, Os Amantes, A Papisa, O Papa, O Ermitão, O Pendurado, O Juízo.

## jungian terms

| en | pt |
|---|---|
| Self | Self (capitalised, as most Brazilian Jungian writing does; explained on first use) |
| ego, persona, anima, animus | ego, persona, anima, animus |
| shadow | sombra |
| puer, senex | puer, senex (puer aeternus) |
| divine child | criança divina |
| trickster | trickster (o trapaceiro) |
| Great Mother | Grande Mãe |
| hero | herói (o arquétipo do herói) |
| individuation | individuação |
| inflation | inflação (do ego) |
| enantiodromia | enantiodromia |
| transcendent function | função transcendente |
| thinking, feeling, sensation, intuition | pensamento, sentimento, sensação, intuição |
| introversion of libido | introversão da libido |
| nigredo, albedo, rubedo | nigredo, albedo, rubedo |
| mandala | mandala |
| night sea journey | travessia noturna pelo mar |
| complex | complexo |
| projection | projeção |
| archetype | arquétipo |
| collective unconscious | inconsciente coletivo |

Keep the English's short explanation of each term the first time ("a persona, a cara pública").

## banned in pt

Same spirit as the English list; the validator rejects (case-insensitive): travessão (—), "!", abrace/abraçar, mergulhe fundo, tapeçaria, navegar, desbloquear, empoderar, reino, farol, transformador(a), sinergia, vibração, manifestar, energias, profundamente, jornada, autodescoberta, o universo quer/está, tudo acontece por um motivo, estava escrito, tempo divino, energia poderosa, trabalho de sombra, é importante, lembre-se de que, em última análise, em conclusão, um lembrete, serve como, não apenas, não só, não se trata de, esta/essa combinação, estas/essas cartas, esta/essa dupla, este/esse par, querida/querido.

## lengths

Portuguese runs ~15–25% longer than English, so the word limits are wider; sentence limits are the same.

| layer | words |
|---|---|
| title | 2–8 |
| keywords | same number of items as English, ≤ 8 words each |
| summary | 28–88 |
| negative | 12–56 |
| advice | 10–50 |
| reversed.* | 12–56 |
| jungian | 40–112 |

Titles and keywords: capital first letter, no full stop, sentence case ("O especialista larga o bastão", not title case).
