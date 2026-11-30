# combos: file format and layout

Draft for issue #9. Nothing in the app reads these files yet.

## one file per unordered pair

`combos/<a>-<b>.json`, where `a` comes before `b` in deck order (m00–m21, then wands, cups, swords, pents 01–14, as in `src/decks.ts`). Each file holds **both orders** of the pair, because they are written in one prompt and should be reviewed side by side.

- 78 × 77 / 2 = **3,003 files**, 6,006 readings.
- `m19-m21.json` holds Sun→World and World→Sun. `cups12-swords14.json`, `wands10-pents04.json`, `m00-cups01.json`, and so on.

```jsonc
{
  "pair": ["m19", "m21"],          // deck order, matches the file name
  "by": "claude",                   // "claude" | "qwen"
  "reviewed": false,                // flipped after the review pass
  "readings": [
    { "first": "m19", "second": "m21", ... },   // always pair[0] first
    { "first": "m21", "second": "m19", ... }
  ]
}
```

Each reading has `title`, `keywords`, `summary`, `negative`, `advice`, `reversed {first, second, both}` and `jungian`. Every text is `{ "en": "...", "pt"?: "..." }` (keywords: `{ "en": [...], "pt"?: [...] }`), the same `{pt, en}` shape as the card study, with `pt` optional until the translation pass.

- TypeScript: `ComboFile` / `Reading` in `src/combos.ts`
- JSON Schema: `docs/combos/combo.schema.json` (shape only; usable for structured output on Kaggle)
- Validator: `python3 scripts/validate_combos.py [files]` checks shape, ids, file name, word counts and banned phrases. Stdlib only, so it can be copied into the Kaggle notebook and imported (`from validate_combos import validate`).

Why per pair and not per card-1: the unit of writing and review is the pair (both orders together), and per pair is what keeps the two orders consistent. Per-card-1 files (78 files of 77 readings) would split every pair across two files.

## size

Measured on the six samples: ~285 words per reading, **~3.7 KB per file minified** (4.4 KB pretty-printed), ~1.4 KB gzipped.

| | english | english + portuguese |
|---|---|---|
| raw, 3,003 files | ~11 MB | ~22 MB |
| one zip | ~4 MB | ~8.5 MB |

## how the app would find a pair

```ts
import { pairKey, readingOf } from '@/combos';
const file: ComboFile = load(pairKey(a, b));   // "m19-m21"
const reading = readingOf(file, a);            // the order the cards came out in
```

11–22 MB of JSON is too much to put in the JS bundle (every OTA update would ship it, and the card-study style static `import` would load all of it at startup). Proposal: a script packs `combos/*.json` into one `combos.zip`, published as a GitHub release asset like the RWS deck; the app downloads it the first time the booklet is opened, unzips it with `fflate` (already a dependency) into the document directory, and reads one small file per lookup. New text means a new release asset and a version bump in the app, not an app update.
