# backlog

- kosync keeps one spot per book, so reading in Familiar's reader moves the listening spot too (and the other way round), as in Calliope and KOReader.
- if a tarot book ever gets a human recording on ares, `/audiobooks` serves that instead of kokoro and Familiar's book.json no longer matches the tracks.
- PDFs don't share their reading spot yet (calliope's tarot books are all EPUB).
- card combinations (#9): 810 of 3,003 pairs published; rerun `node scripts/pack_combos.mjs ~/wt/familiar-combos/combos --publish` as the qwen run lands more, then the review pass and Portuguese. Close #9 when all 3,003 are in.
- privacy policy (`gh-pages`, `docs/privacy.md`): replace the contact placeholder in both languages; add Apple purchases when StoreKit lands, and Expo if OTA is turned on for the public build; recheck it whenever the public build gains a network call. Link it from the public build's settings (App section) once Mars approves the app change.
