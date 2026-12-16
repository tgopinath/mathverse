# MathVerse

A 2D cartoon maths universe for children aged 3–8: a world map, companions, hands-on
mini-games, rewards, adaptive difficulty and a gated parent dashboard. Works offline.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the product architecture, screen flow,
design system, curriculum map, learning engine and roadmap.

## What's playable now

- **11 worlds:** Number Forest, Addition Village, Subtraction Mountain, Multiplication Galaxy,
  Candy Kingdom, Shape City, Measurement Island, Time Town, Money Market, Brain Puzzle Kingdom,
  and Word Garden (reading, always open)
- **40 games**, each with 3 levels, covering 50 skills (see the catalogue in docs/ARCHITECTURE.md)
- **Grade 5 fractions and decimals** (Candy Kingdom): **Fraction Lab** adds and subtracts fractions
  with unlike denominators (including mixed numbers), multiplies fractions and fractions by whole
  numbers, and divides unit fractions by whole numbers and whole numbers by unit fractions.
  **Decimal Dock** compares and rounds decimals to thousandths, adds and subtracts them, and
  multiplies and divides decimals (by whole numbers, by 10/100/1000 and by tenths). All the maths
  is exact (whole-number thousandths and integer fractions), with generator tests
- **Word Garden** (early reading, English): **Letter Sounds** (first letter, last letter, missing
  middle vowel of a picture word), **Read and Match** (read a word, a number phrase like "four
  pears", or a sentence, then tap its picture; the words are never read out unless the child asks
  for a hint) and **Sight Word Pop** (three levels of common words). Reading games are English only
- **Watch and learn videos**: five short original cartoons (counting to 10, halves and quarters,
  adding on a number line, tenths, adding unlike fractions), drawn in code by
  `tools/videos/scenes.js` and recorded to MP4 with `node tools/videos/render.mjs`. Each has
  English captions (WebVTT) and an optional read-aloud of the captions in the device voice; the
  music is a synthesized original tune. On the web the videos stream (not precached); the native
  apps bundle them
- **Fraction Wall** (Candy Kingdom) goes past halves and quarters: compare unit fractions, find
  equal fractions (2/3 = 4/6) and write tenths as decimals (0.7)
- **Story Time** (Brain Puzzle Kingdom): short narrated picture stories set at home, the market,
  a temple festival and Deepavali, each ending in an adding, taking-away, groups or sharing question.
  Story text is English for now; Tamil and Hindi fall back to English like the other Phase 3 games
- Six companions with seven moods and six costumes, stickers, badges, coins, daily mission
- Adaptive learning engine (per-skill levels, mastery, hints, never speed-based)
- Parent gate, dashboard (time, accuracy, skill status, heatmap, insights), play limits,
  quiet hours, language (English / Tamil / Hindi), audio volumes, reduced motion, high contrast,
  export and delete data

- **Content admin** at `#/admin` (own passcode): question bank with 7 answer types and live
  preview, Bonus Challenges per world, world/game/skill editor, image and audio uploads,
  performance stats, problem reports, content pack export/import
- Parent PIN, data-retention setting, and `firestore.rules` / `storage.rules` for the cloud backend

- **Android and iOS apps** (Capacitor) with the whole app bundled inside: works offline, adaptive
  icon and splash, Android back button, progress protected in native storage
- **Offline web**: the service worker precaches everything; fonts are self-hosted
- **Parent accounts and sync** across devices (Firebase), switched on by adding a Firebase config

## Not built

- **Live tutors** need real, vetted people and a booking and safeguarding process, so they are not part of the app.

## Run

```bash
npm install
npm run dev      # http://localhost:5320
npm test         # learning engine, rewards, recommender, curriculum, generators, question bank, uploads, privacy
npm run build    # production build in dist/ (static, deploy anywhere)
npm run android  # Android debug APK
npm run ios      # iOS simulator build
```

Store releases, Firebase setup, environments and rollback: [docs/RELEASE.md](docs/RELEASE.md).

Progress is stored on the device. It goes to the cloud only if a parent signs in to an account.
