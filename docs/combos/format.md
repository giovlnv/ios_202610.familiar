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

**Portuguese is stored inline** (decided for the translation pass): each text gets its `pt` next to its `en` in the same file, not a parallel `combos-pt/` set. The schema, `T`/`tx()` in `src/combos.ts` and `scripts/pack_combos.mjs` already handle it, so the app needs no change: in Portuguese it shows `pt` and falls back to `en` for untranslated files, and one zip carries both languages. How to write it: `docs/combos/style-guide-pt.md`; merge with `scripts/combos_pt_merge.py`, check with `validate_combos.py --require-pt`.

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

## delivery: one first-open download with the card photos (decided)

11–22 MB of JSON stays out of the JS bundle (every OTA update would ship it, and a static `import` like the card study's would load all of it at startup). It comes down **together with the card photos, in one first-open download**. Design note only; nothing below is built yet.

**Today.** `downloadRws()` in `src/decks.ts` fetches the 78 RWS photos one by one from the `deck-rws` release (~15.5 MB) into `Documents/decks/rws/`, and only when the user taps "Get Rider-Waite-Smith" in Settings. Until then the card study shows the photos straight from the release URL (`rwsUri` in `src/cardStudy.ts`).

**Proposed.**

1. `scripts/pack_combos.py` zips `combos/*.json` (minified) into `combos-<n>.zip` and uploads it to a `combos` release next to `deck-rws`. ~4 MB in English, ~8.5 MB with Portuguese.
2. `src/decks.ts` gets one entry point for the first-open step, which `downloadRws` folds into:

   ```ts
   export const COMBOS_VERSION = 1;               // bump + OTA = new text, no reinstall
   export async function downloadStarter(onProgress: (done: number, total: number) => void) {
     const total = CARDS.length + 1;
     await downloadRws((n) => onProgress(n, total));                     // the 78 photos, as now
     await downloadCombos(); onProgress(total, total);                   // one zip
   }
   async function downloadCombos() {
     const tmp = new File(Paths.cache, 'combos.zip');                    // same pattern as importDeckFromUrl
     await File.downloadFileAsync(`${COMBOS_URL}/combos-${COMBOS_VERSION}.zip`, tmp, { idempotent: true });
     const dir = new Directory(Paths.document, 'combos');               // replaced as a whole
     if (dir.exists) dir.delete();
     dir.create();
     for (const [name, data] of Object.entries(unzipSync(await tmp.bytes()))) new File(dir, name).write(data);
     new File(dir, 'version.txt').write(String(COMBOS_VERSION));
     tmp.delete();
   }
   ```
3. A first-open screen (or a sheet on first launch) runs `downloadStarter` with one progress bar: "Downloading cards and combinations…". The Settings button stays for re-downloading. Already-present photos are skipped, so for people who already have RWS the step is just the zip.
4. Lookup: read `Documents/combos/<pairKey(a, b)>.json` with `File.textSync()`, parse it, then `readingOf(file, a)`.
5. Updates: on launch, if `combos/version.txt` is lower than `COMBOS_VERSION`, fetch the new zip in the background and swap the folder. The photos are not downloaded again.

Photos and combos stay **two assets fetched in one step**, not one zip: a text fix then costs ~4 MB instead of ~20 MB, and the photos keep their current per-file download (resumable, and the card study can keep using the release URLs as a fallback). If you would rather have literally one file, `pack_combos.py` can put `rws/*.jpg` in the same zip and `downloadStarter` unzips both folders; the only cost is re-downloading the photos with every text update.
