# backlog

- kosync keeps one spot per book, so reading in Familiar's reader moves the listening spot too (and the other way round), as in Calliope and KOReader.
- if a tarot book ever gets a human recording on ares, `/audiobooks` serves that instead of kokoro and Familiar's book.json no longer matches the tracks.
- PDFs don't share their reading spot yet (calliope's tarot books are all EPUB).
- card combinations (#9): 1,250 of 3,003 pairs published (1,140 reviewed, 231 with Portuguese). Republish with `node scripts/merge_combos.mjs --publish` (committed pair files of the pt, review and qwen worktrees; per pair the copy with pt, else reviewed, else any valid one) as the qwen run, review pass and Portuguese land more. Close #9 when all 3,003 are in.
- privacy policy (`gh-pages`, `docs/privacy.md`): add Apple purchases when StoreKit lands, and Expo if OTA is turned on for the public build; recheck it whenever the public build gains a network call.
