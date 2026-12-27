<div align="center">

<img src="assets/icon.png" width="96" alt="Familiar app icon: a black cat silhouette in front of a golden moon" />

# Familiar

*your familiar knows the way.*

A study companion on iPhone for tarot, Lenormand, astrology, numerology, systems of your own and any subject you study: books become audiobooks read on the phone, your notes, readings and flashcards live next to them, and a small witch's familiar walks the path with you.

<img src="assets/hero.jpg" width="300" alt="Shadow, a black cat, walking a moonlit path lined with lanterns for each study path" />

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-1B1F23?logo=expo)
![React Native](https://img.shields.io/badge/React%20Native-TypeScript-3178C6?logo=typescript&logoColor=white)
![iOS 17+](https://img.shields.io/badge/iOS-17%2B-0D1626?logo=apple)
![Status](https://img.shields.io/badge/status-personal%20build-D9B45B)

</div>

---

## The idea

Studying means reading dense books, connecting symbols and practising. Familiar puts that into one app:

1. **Listen and read**: a book is read aloud with the text following along, or read on real pages with "Listen from here".
2. **Think out loud**: notes tied to the exact passage, highlights and bookmarks, questions to Claude.
3. **Practise**: log readings in the Journal (tarot, Lenormand, your own decks), or keep notes and flashcards for a study subject.
4. **Keep track**: statuses, ratings, stats, streaks and a year in review.

The mascot is the point of view: *becoming familiar* is learning. Your familiar (Shadow, the black cat, by default) reads along, sleeps at night, and can be petted.

## Highlights

| | |
|---|---|
| 🎧 **Audiobooks** | Voiced on the iPhone (Kokoro) while you listen, or on ares (personal build: the same calliope audio as the Calliope app, with listening and reading progress shared with Calliope and the Kindle, most recent wins); follow-along text, card view, text style, speed, sleep timer, lock screen; own-key cloud voices (Gemini, ElevenLabs) |
| 📖 **Your own books** | DRM-free EPUB, text or scanned PDF (text recognition on the phone), MP3/M4A/M4B audiobooks with chapters; "Open in Familiar" from other apps |
| 📄 **Reader** | Real pages for EPUB (or scroll), PDF pages linked to the audio, Listen from here, follows the audio, search, bookmarks and highlights |
| 🃏 **Paths** | Tarot (card study and card combinations booklets), Lenormand (Grand Tableau, combinations), astrology (birth chart list, today's sky), numerology (Pythagorean, Chaldean, Cabalística), systems of your own |
| 🗂️ **Study subjects** | Name any subject; notes and flashcards in the Journal; simple or spaced review; flashcards from passages, highlights and notes |
| 📝 **Notes and consults** | Notes keep the time and the passage; Ask Claude consults (personal build) |
| 📚 **Tracker** | Statuses, half-star ratings, relistens, diary, shelves, Top 4, ranked lists, genres, stats, streaks, year in review, share images |
| 🐈‍⬛ **Familiars** | Cat (6 coats, 2 builds, stripe and mark colours), bat, crow, spider; idle, reading, sleeping and walking poses; blinking, tail swish, petting with haptics; link a familiar to a path |
| 🌗 **Look** | Plum and gold plus four element themes, dark and light; six app icons; home-screen widget; Siri shortcuts; English and Portuguese |
| ☁️ **Your data** | Everything stays on the phone, with file backups, automatic backups to your home server (ares, personal build) and a storage screen. The personal build also sends error reports to Expo Observe, with every error message removed first |

<div align="center">
<img src="assets/icons/classic.png" width="64" alt="Classic icon" />&nbsp;
<img src="assets/icons/plum.png" width="64" alt="Plum icon" />&nbsp;
<img src="assets/icons/water.png" width="64" alt="Water icon" />&nbsp;
<img src="assets/icons/fire.png" width="64" alt="Fire icon" />&nbsp;
<img src="assets/icons/earth.png" width="64" alt="Earth icon" />&nbsp;
<img src="assets/icons/air.png" width="64" alt="Air icon" />
<br /><sub>Classic · Plum · Water · Fire · Earth · Air</sub>
</div>

## How a book becomes an audiobook

Two ways in:

- **Your own file**, all on the phone: EPUB/PDF → chapters (text recognition for scans) → you check the sections → voiced on the iPhone while you listen.
- **From calliope** (personal build): tarot books live in calibre on ares (type `nonfiction.tarot`); Kokoro voices them at night and the calliope api serves `book.json` and the chapter audio (`/familiar/books`). The app picks them up by itself, streams them or downloads them for offline. Add book in the app is paused until calliope can take uploads.

`book.json` holds every section's paragraphs with start and end times, which is what makes the text follow along. When a book's `book.json` changes (the move from the old GitHub library, or a regenerated book), notes, progress, highlights, card links and flashcards move to the same passage in the new split (`src/remap.ts`).

## Built with

- **App**: Expo SDK 57 · React Native · TypeScript · Expo Router · expo-audio · react-native-svg (the familiars are SVG templates recoloured at runtime) · Kokoro on Core ML · a local Expo module (AVFoundation, PDFKit, Vision) · astronomy-engine · Playfair Display
- **Books**: calibre and the calliope api on ares (Kokoro text-to-speech at night)
- **Design**: Figma (design system, screens, brand) and a Claude design canvas for the mascot drawings
- **Data**: local files on the device · backups to ares (the calliope api, `PUT/GET /familiar/backup`, 30 daily copies) · calliope api for books and audio · Open Library · Open-Meteo geocoding

## Privacy

Privacy policy of the public (App Store) build: [English](https://giovlnv.github.io/ios_202610.familiar/privacy/) · [Português](https://giovlnv.github.io/ios_202610.familiar/privacy/pt-br/) ([notes](docs/privacy.md)).

## Installing (no App Store, no Mac)

[`build-ios.yml`](.github/workflows/build-ios.yml) builds the app on GitHub's macOS runners when it is run by hand on `main` (or on a `v*` tag) and publishes `Familiar.ipa` under **Releases → latest**. Runs on other branches keep the `.ipa` as a workflow artifact. Input `variant`: `personal` (default) or `public`.

Install with **marsign** on ares (`giovlnv/linux_202610.marsign`): it signs the `.ipa` with the free Apple ID, installs it over Wi-Fi and re-signs it every week (`marsign-refresh.timer`). AltStore is no longer used.

Every push to `main` runs [`checks.yml`](.github/workflows/checks.yml) (typecheck, lint with 0 warnings, tests, iOS bundle). A push that changes what goes into the bundle (`src`, `assets`, `modules`, app config, package files) also publishes an over-the-air update ([`ota.yml`](.github/workflows/ota.yml), EAS Update, runtime = app version) after its own run of the checks; pushes touching only `.github`, `.claude`, `claude/`, docs, scripts, combos or markdown publish nothing. Only native changes need a new `.ipa`; they wait on a `reinstall` branch and bump `version` in `app.json`.

## Development

```bash
npm install
npx expo start      # dev server
npx tsc --noEmit    # typecheck
npx expo lint       # lint
node --test scripts/   # unit tests (remap)
```

- Card studies live in `src/card-study/` (one JSON per card); after adding or editing one run `python3 scripts/sync_card_study.py`. The printable booklet: `python3 scripts/card-study/build_booklet.py` (needs `pypdf` and `google-chrome`; art and fonts next to it).
- Card combinations (#9) are not in the bundle: `node scripts/pack_combos.mjs <combos-dir> --publish` zips the valid pair files (skipping any still being written) into `combos-<version>.zip`, uploads it and `manifest.json` to the `combos` release (next to `deck-rws`) and keeps the last two zips. The version is the UTC minute it was packed; phones read the manifest on launch and on coming back (at most hourly) and swap in the newer zip, no OTA needed. Run it again as more pairs land. Needs `gh` logged in with write access (as Mars: `GH_TOKEN=$(cat ~/.config/gh-giovlnv/token)`). Format, style guide, prompt and pt guide are in `docs/combos/`; check the pairs with `python3 scripts/validate_combos.py` (`--require-pt` for translated ones).

- Add packages with `npx expo install`. `ios/` and `android/` are generated: configure native behaviour in `app.json` and config plugins.
- Check the versioned Expo docs before touching Expo APIs (see [AGENTS.md](AGENTS.md)).
- `src/familiar-art.ts` is generated from the mascot drawings; don't edit it by hand.

```
src/app/                    screens (Expo Router)
  (tabs)/                   Home · Library · Search · Journal · Profile
  (tabs)/(home,…,profile)/  shared screens: settings/, book/, read/, import, study/review, familiars…
  onboarding.tsx            first-launch setup
  player/[id].tsx           player
src/components/             Player, PagedChapters, PdfBook, StudyJournal, Familiar, Cards, Tableau…
src/familiar.ts             familiars and paths
src/playback.tsx · voicer.ts  audio and voicing on the phone
src/ownBooks.ts · reader.ts   imported books, reader
src/tracker.ts · journal.ts · study.ts  tracker, reading journal, study subjects
src/lenormand.ts · astrology.ts · numerology.ts · systems.ts  paths
src/i18n.ts · i18n-pt.ts    English and Portuguese
src/variant.ts              personal / public build
modules/audio-encoder/      native module: m4a, PDF text and pages, OCR, audio chapters, iPhone voices
targets/widget/             home-screen widget
```

## Status

Personal build (1.7.0), used daily. A public App Store version (no Claude, voices on the phone, bring your own books, paid extras) is being prepared. See [ROADMAP.md](ROADMAP.md).

<div align="center"><sub>Made by <a href="https://github.com/giovlnv">@giovlnv</a> with Claude.</sub></div>
