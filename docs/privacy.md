# privacy policy (public build)

- English: https://giovlnv.github.io/ios_202610.familiar/privacy/
- Português: https://giovlnv.github.io/ios_202610.familiar/privacy/pt-br/

The pages live on the `gh-pages` branch of this repo (GitHub Pages from its root; `index.html`, `style.css`, `privacy/`, `privacy/pt-br/`). Edit them there and keep both languages in step. Effective date 10 December 2026. Sections: what stays on the iPhone, backups, downloads, lookups, own-key cloud voices, purchases (none yet), what we do not do, deleting, children (not directed at under-13s), changes (accounts, sync and Android not covered; policy updated before they ship), contact (gvnnvlnv@gmail.com).

Written from the public build's code paths (`isPublic`, `src/variant.ts`), not from the plan. Update the policy when any of these change:

- network: GitHub releases (`deck-rws`, `deck-lenormand`, `combos`: `src/decks.ts`, `src/comboFiles.ts`, `src/cardStudy.ts`), Hugging Face voice files (`react-native-executorch`, `src/languages.ts`), a deck link the user types, Open Library search and covers (`src/tracker.ts`), genres from Open Library, Goodreads and Amazon (`src/genres.ts`), Open-Meteo geocoding (`src/components/PlaceField.tsx`), own-key Gemini and ElevenLabs voices (`src/cloudVoices.ts`, keys in the keychain)
- no accounts, analytics, crash reporting or ads (error reports, `src/errorReports.tsx`, are in the personal build only: `build-ios.yml` leaves the native library out of the public one); backups are a file through the share sheet (`backupToFile` in `src/sync.ts`); ares and calliope need an address and token that the public build has no screen for
- `expo-updates` is off in the public build (`app.config.ts`), so it contacts no update server; if OTA is turned on for it, add Expo to the policy
- StoreKit (paid tiers) is not in the code yet; add Apple purchases when it lands
