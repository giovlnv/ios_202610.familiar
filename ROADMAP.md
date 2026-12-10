# Roadmap

What's done and what's pending, kept short. The detailed history of every decision and feature lives in the project docs (and in `git log`).

Last revised: 21 Oct 2026 · app 1.7.0 · two builds from one code base: **personal** (Claude, everything free) and **public** (App Store, no Claude, paid extras)

---

## Done ✅

**Listening**
- Card size (2026-11-30): a slider in the player's Aa sheet makes the card smaller (7 stops, small to large) for every book; the passage gets the freed lines
- Marquee titles (2026-11-30): long titles in the player, mini player and lists stay on one line and scroll when they don't fit (ellipsis with Reduce Motion)
- Audiobook player: follow-along text, notes, speed menu, 15 s skips, mini player, sleep timer, lock screen, text style, card view per section
- Voices made on the iPhone (Kokoro) or on ares (calliope, since 2026-11-20; the GitHub library is retired); streaming or downloaded audio; own-key cloud voices (Gemini, ElevenLabs); Arabic with the iPhone voice
- Ask Claude consults (personal build); explanations removed 2026-11-30 (#17), for good in both builds (2026-12-01)

**Books**
- Add books through the library pipeline (split review, cancel), or import your own: DRM-free EPUB, text and scanned PDF, MP3/M4A/M4B audiobooks with chapters, "Open in Familiar"
- Reader: EPUB with real pages (or scroll), PDF pages linked to the audio, Listen from here, follows the audio
- Search in books and notes; bookmarks and highlights; export audio
- Book overview: Sections, Notes, Consults and Flashcards
- Tracker: statuses, ratings, diary, shelves, Top 4, lists, genres, stats, year in review

**Paths**
- Card combinations booklet (#9, 2026-12-10): pick two cards in order for the pair's title, keywords, summary, caution, advice, reversals and a jungian reading; two-card readings link to it; text downloads on first open next to the card photos (English; pairs still being written show "not written yet")
- Tarot, Lenormand, astrology, numerology (Pythagorean, Chaldean, Cabalística), systems of your own
- Study subjects: notes and flashcards in the Journal, simple or spaced review, flashcards from passages, highlights and notes
- Home and Profile pages per path; books tagged to paths

**Familiar and look**
- Familiars (cat, bat, crow, spider), poses, petting, sleep, idle animations, onboarding, empty states
- Themes, six app icons, widget, Siri shortcuts, share images and streaks
- Portuguese app UI (French and Arabic for books and voices); pronouns

**Data and launch prep**
- Local data, file backups and automatic backups to ares (since 2026-11-18; GitHub backups stopped), storage screen
- Public build switch; paid plans and prices decided; App Store labels drafted
- Privacy policy online (2026-12-10), English and Portuguese: [giovlnv.github.io/ios_202610.familiar/privacy](https://giovlnv.github.io/ios_202610.familiar/privacy/) and [/privacy/pt-br](https://giovlnv.github.io/ios_202610.familiar/privacy/pt-br/); notes in [docs/privacy.md](docs/privacy.md)

---

## Pending 📋

**Now**
1. Card combinations: finish the 3,003 pairs (#9), keep the review pass caught up, then Portuguese for the rest (majors x majors done, PR #23)

**Public version**
3. Free and paid tiers with StoreKit
4. TestFlight → App Store
5. Accounts + sync, then Android

**Design (with the illustrator)**
6. Expressions (angry, silly, happy)
7. Element vial redesign
8. More poses and per-path props
9. Study subject emblem
10. Wordmark fine-tuning
11. Later for the public build: petting sounds, paid familiars (owl, toad, snake), accessories

**Only when a book needs it**
12. Western "Kabbalah 22" numerology, Hebrew gematria
13. Meanings for Lenormand, astrology and numerology from books

---

## Constraints

- Copyrighted books and audio stay in the **private** library repo; this repo is public so iOS builds are free
- 2,000 free Actions minutes/month on the private repo; voicing on the phone keeps that low
- Native changes need a new `.ipa` + reinstall; everything else arrives over the air
