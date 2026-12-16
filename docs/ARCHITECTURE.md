# MathVerse — Product Architecture, Curriculum & Roadmap

MathVerse is a 2D cartoon maths universe for children aged 3–8. Children walk a companion
across an illustrated map of ten worlds, play short hands-on mini-games, and earn stars,
coins, stickers and costumes. Parents get a gated dashboard with skill mastery, trends and
recommendations.

This document is the source of truth for the product. "Built" marks what ships in this
repository today; everything else is planned and scheduled in the roadmap at the end.

---

## 1. Platform decision

| Concern | Decision | Why |
|---|---|---|
| UI + games | **React 18 + TypeScript + SVG/CSS**, built with Vite | One codebase for web, Android and iOS. Games are touch-first SVG/HTML scenes, so they stay crisp at any size, are accessible to screen readers, and run well on low-end Android. Phaser would add ~1 MB and a canvas that is harder to make accessible; none of the 30 planned games needs a physics engine. |
| Android / iOS | **Capacitor** wrapper around the same build (Phase 6) | Same code as the web, native app-store packaging, WebView performance is enough for SVG scenes. Expo/React Native would split the game layer from the web. |
| Offline | **Local-first store** (localStorage now, IndexedDB in Phase 6) + service worker | The app is fully playable with no network. Sync is additive (see §8). |
| Backend | **Firebase** Auth (parent accounts only), Firestore, Cloud Functions, Storage (Phase 6) | As specified. Security rules are written (`firestore.rules`, `storage.rules`); wiring needs your Firebase project. |
| Narration | Web Speech API now; recorded voice packs per language later | Works offline on most devices today; recorded packs replace it without code changes in games (`say()` is the only entry point). |
| Music + SFX | Synthesised with Web Audio | Zero download size, separate music / effects / voice volumes. |

### Module boundaries (built)

```
src/
  lib/learning.ts     Learning engine: mastery, levels, adaptation (pure, tested)
  lib/recommend.ts    Next-activity recommender + parent insights (pure, tested)
  lib/rewards.ts      Stars, coins, XP, stickers, badges, daily mission (pure, tested)
  lib/store.ts        Local-first progress service (profiles, sessions, settings)
  lib/audio.ts        Narration, sound effects, world music
  lib/i18n.ts         Localisation service (English, Tamil, Hindi)
  lib/rng.ts          Seeded randomness for reproducible questions
  data/curriculum.ts  Skills, prerequisites, worlds, game catalogue
  games/generators.ts Question engine: one pure generator per game, per level (tested)
  games/*.tsx         Mini-game scenes (interaction only, no progress logic)
  games/GameHost.tsx  Shared gameplay loop: intro → rounds → feedback → results
  screens/*.tsx       Child interface and parent interface (separate, gated)
  art/, components/   Illustration kit, companions, design-system components
```

Games never touch storage. A game receives a question and reports `onAnswer(correct)`;
`GameHost` owns attempts, hints, adaptation, rewards and saving. Adding a game means adding
one generator and one scene.

---

## 2. Screen flow

```
Welcome ──Let's play──► (no profiles) ► Parent gate ► Profile setup ─┐
   │                    (profiles)    ► Who's playing? ──────────────┤
   └─Grown-ups─► Parent gate ► Parent dashboard ◄─► Parent settings   │
                                                                      ▼
            ┌──────────── Home (daily mission, continue, progress) ◄──┘
 Bottom tabs│ Home · Map · Rewards
            ▼
        World map ─► World landing (objectives, skill progress, games) ─► Game
                                                                          │
     Game: intro + demo ► 5 rounds (tap/drag/hop/pop) ► feedback ► Results┘
     Results: stars, skills practised, coins, new stickers ► Play again / Next game / Map
     Daily limit or quiet hours reached ► Rest screen (sleeping companion)
```

All screens are built. Android back button maps to browser history (hash routes).

---

## 3. Design system (built — `src/styles.css`, `src/components`, `src/art`)

- **Type:** Baloo 2 (Latin + Devanagari) and Baloo Thambi 2 (Tamil). Body 18 px, numbers in games 28–56 px.
- **Colour tokens:** sky `#bfe9ff`, grass `#7ed957`, sun `#ffd23f`, coral `#ff7a6b`, grape `#8b6cf6`, ink `#2b2350`, cream `#fff8ec`. Each world has its own primary/secondary pair; feedback uses green (correct) and warm orange (try again) — never red.
- **Shape:** 24 px radius cards, chunky buttons with a 4 px bottom "press" shadow, round number buttons ≥ 72 px.
- **Touch:** every child target ≥ 64 px; parent targets ≥ 44 px. No time pressure anywhere.
- **Motion:** bob, pop, wiggle, snap, confetti, star burst, chest opening, gate opening. A *Reduced motion* setting (defaulting to the OS setting) turns all of it off. No flashing.
- **Contrast:** a *High contrast* setting thickens outlines and darkens text.
- **Companions:** Rabbit, Cat, Dinosaur, Fox, Panda, Robot, drawn from one SVG rig with seven
  moods (idle, happy, thinking, celebrate, encourage, walk, sleep) and six costumes.

---

## 4. Curriculum map

### Tracks

| Track | Ages | Starting level | Interaction style |
|---|---|---|---|
| A · Little Explorers | 3–5 | 1 (Easy) | One step, objects, audio first, numbers ≤ 10 |
| B · Curious Learners | 5–6 | 1→2 | Two steps, drag and drop, numbers ≤ 20 |
| C · Math Champions | 6–8 | 2 | Multi-step, number lines, numbers to 100 |

Levels are per skill, not per child: a champion can be on Level 3 in counting and Level 1 in subtraction.

### Skills (built: worlds 1–3)

| Skill | Objective | Prerequisites | Games |
|---|---|---|---|
| `count-10` Counting to 10 | Count a set of up to 10 objects, one number per object | — | Animal Counter, Fruit Basket |
| `count-20` Counting to 20 | Count sets of 11–20 objects accurately | count-10 | Animal Counter (L3), Fruit Basket (L3) |
| `recognise` Number recognition | Recognise written numerals to 20 | — | Bubble Numbers |
| `order` Number order | Put numbers in order; count in 1s, 2s, 5s, 10s | count-10 | Number Train |
| `before-after` Before, after, between | Name the number before, after or between | order | Bubble Numbers (L3) |
| `add-objects` Adding with objects | Combine two groups and count the total | count-10 | Fruit Addition |
| `add-line` Adding on a number line | Count on from a number on a number line | add-objects, order | Number Bridge |
| `sub-objects` Taking away | Remove objects and count what remains | add-objects | Balloon Pop, Candy Takeaway |
| `sub-missing` Missing-number subtraction | Find how many were taken away | sub-objects | Balloon Pop (L3) |

### Skills added in Phase 3 (worlds 1–10)

| Area | Skills |
|---|---|
| Number | `bonds` number bonds, `place-value` tens and ones, `sub-line` counting back |
| Multiplication Galaxy | `equal-groups`, `skip-count`, `times-tables`, `arrays` |
| Candy Kingdom | `sharing`, `remainders`, `fractions` |
| Shape City | `shapes-2d`, `shapes-3d`, `symmetry`, `patterns` |
| Measurement Island | `compare-measure`, `length`, `weight`, `capacity` |
| Time Town | `routines`, `calendar`, `clock` |
| Money Market | `coins`, `money-add`, `change` (play rupees only, no real payments) |
| Brain Puzzle Kingdom | `sequences`, `logic`, `classify` |
| Candy Kingdom (Grade 5) | `fraction-add`, `fraction-multiply`, `decimal-place`, `decimal-ops` |
| Word Garden | `letters`, `read-words`, `sight-words` |

50 skills in total, each with an objective, age bands and prerequisites (`src/data/curriculum.ts`).

### Game catalogue (33, all built)

| World | Games and mechanics (Level 1 → Level 3) |
|---|---|
| Number Forest | **Animal Counter** tap-to-count · **Fruit Basket** drag to match · **Number Train** order carriages · **Bubble Numbers** find / before / after / between · **Missing Number** fill gaps, skip-count paths · **Number Detective** dots → ten-frames → tens-and-ones blocks |
| Addition Village | **Fruit Addition** pour and count · **Number Bridge** count on along a number line · **Rocket Addition** pick two cans that make a total (number bonds) · **Bakery Calculator** fill an order, type the total |
| Subtraction Mountain | **Balloon Pop** pop and count what's left / how many popped · **Candy Takeaway** give away, type what's left · **Rabbit Run** count back on a number line · **Subtraction Rescue** missing number in any position |
| Multiplication Galaxy | **Star Groups** make equal groups, then total · **Alien Snacks** repeated addition → times facts · **Space Tables** skip count on a number chart · **Robot Factory** build arrays with row/column steppers, then any array for a total |
| Candy Kingdom | **Candy Sharing** deal fairly, then remainders · **Pizza Party** halves → quarters → any fraction |
| Shape City | **Shape Builder** fill dotted outlines to build a house, car, rocket, castle · **Shape Detective** 2D then 3D shapes in everyday things · **Mirror Magic** complete symmetric grids · **Pattern Painter** AB → AAB → ABC patterns |
| Measurement Island | **Measuring Mission** compare → measure with blocks → balance kilogram weights · **Fill It Up** full/empty/half → pour cups → how many more |
| Time Town | **Clock Adventure** drag clock hands: o'clock → half past → quarter times · **Day Planner** order a day → days of the week → months |
| Money Market | **Little Supermarket** pay exactly with ₹1–₹50 → add two prices · **Change Maker** find the coin → give change from ₹10 → from ₹50/₹100 |
| Candy Kingdom (Grade 5) | **Fraction Lab** related denominators → any unlike denominators and mixed numbers → multiply fractions and divide with unit fractions · **Decimal Dock** compare and round to thousandths → add and subtract → multiply and divide |
| Word Garden | **Letter Sounds** first letter → last letter → missing middle vowel · **Read and Match** word → number phrase → sentence · **Sight Word Pop** three word lists |
| Brain Puzzle Kingdom | **Math Maze** step through a counting path (1s, 2s, 3s, 5s) · **Number Sudoku** 3×3 → 4×4 · **Treasure Logic** odd one out → number rules → riddles |

The prompt listed 30 games; Measurement Island, Time Town and Money Market each got a second game
(Fill It Up, Day Planner, Change Maker) so no world has only one activity.

### World unlocking

Worlds open as stars add up across all earlier worlds (4 per world for Little Explorers, 3 for
Curious Learners, 2 for Math Champions), so a young child who isn't ready for multiplication can
still reach Shape City and Time Town with stars earned elsewhere. Parents can open everything.

---

## 5. Learning engine (built — `src/lib/learning.ts`)

Every question produces a result: solved on the first try without a hint (score 1),
solved after a retry or with a hint (0.4), or revealed after three tries (0).
For each skill the engine keeps the last 10 results and a level (1–3).

- **Level up** when 4 of the last 5 results *at this level* were first-try, no-hint solves.
  One lucky guess never advances a child.
- **Level down** when the last 3 results at this level were all below first-try. The next
  question also opens with the hint (a worked demonstration) — the "simpler explanation".
- **Speed is never used.** Response time is not recorded for adaptation.
- **Mastery (0–100)** = previous level's ceiling + accuracy at the current level × the
  remaining band (ceilings 45 / 75 / 100). Status: *Mastered* (L3, ≥ 85), *Confident* (≥ 55),
  *Needs support* (≥ 5 attempts and recent accuracy < 40 %), otherwise *Practising*.
- **Within a question:** wrong answer → gentle "Let's try again"; 2nd wrong → hint shown
  automatically; 3rd wrong → the answer is shown kindly and play moves on.
- **Revisiting:** the recommender (`recommend.ts`) mixes skills that need support,
  skills in progress, new skills whose prerequisites are met, and a periodic review of
  confident skills; it avoids repeating the last game.

## 6. Rewards (built — `src/lib/rewards.ts`)

Stars per game (1 for finishing, 2 for ≥ 50 % first-try, 3 for ≥ 80 %), XP, coins,
62 stickers (a gold sticker for each of the 40 games plus 22 milestones), world badges, a daily mission (play 3 games), and a costume wardrobe bought with
earned coins at fixed prices. Worlds open as stars are collected. **No loot boxes, no random
paid rewards, no streak punishment, no real money.**

## 7. Data model

Local store (`src/lib/store.ts`) mirrors the Firestore collections so sync is a copy:

| Collection | Fields | Local |
|---|---|---|
| Users | userId, email, createdAt, accountRole | Phase 6 (parent accounts) |
| ChildProfiles | childId, parentId, nickname, ageGroup, companion, avatar, createdAt | `children[]` |
| Worlds / Games / Skills | static catalogue | `data/curriculum.ts` |
| GameSessions | sessionId, childId, gameId, start, end, questions, firstTry, attempts, hints, stars, level | `sessions[]` (last 1000 kept) |
| SkillProgress | childId, skillId, level, attempts, mastery, status, lastPracticedAt | `progress[child][skill]` |
| Rewards | childId, stickers, badges, costumes, coins, xp | on the child record |
| Settings | childId, language, audio, limits, accessibility | `settings[child]` |

Only a nickname and an age band are collected for a child. No birthday, photo, location,
contact details or free text beyond the nickname.

## 8. Offline and sync

The app is offline-first today: everything is stored on the device and a service worker
caches the app shell after the first visit. Phase 6 adds Firestore sync with these rules:

- Sessions are append-only with client-generated IDs, so they never conflict.
- Skill progress is recomputed from sessions when two devices disagree; the merge keeps
  the union of sessions, so no completed learning session is lost.
- Coins/stickers merge as max/union; spending is recorded as a ledger entry.

## 9. Security and child privacy

- Parent area behind a parental gate (a multiplication question, or a hashed 4-digit PIN) today;
  Firebase Auth for parent accounts in Phase 6. Children never sign in, have no public profile, no chat,
  no ads, no location, no third-party analytics.
- `firestore.rules` restricts every document to its parent's UID; child data is never
  readable by other users. Cloud Functions validate session writes and rate-limit.
- Parents can export or delete a profile, or wipe all data, from the dashboard.
- Compliance targets: COPPA, GDPR-K, India DPDP Act 2023 (verifiable parental consent,
  data minimisation), Google Play Families policy, Apple Kids category.

## 10. Admin content management (built — `src/lib/content.ts`, `src/screens/Admin.tsx`)

Reached at `#/admin` (also linked from Parent dashboard → Privacy → For educators). It has its own
passcode, separate from the parent gate: at least 8 characters, stored as a salted SHA-256 hash,
5 wrong tries lock it for a minute, and the session ends after 30 minutes.

| Area | What admins can do |
|---|---|
| Questions | Create, edit, preview and publish questions. Each has a world, skill (topic), age groups, difficulty 1–3, learning objective, spoken instructions, answer configuration, hint, correct-answer feedback, and optional illustration and audio. Answer types: multiple choice, fill in the blank, object counting, number arrangement, visual comparison, matching pairs, number line. Every question is validated; only valid ones can be published. |
| Bonus Challenges | Each world has a hidden **Bonus Challenges** game that appears as soon as one of its questions is published. It serves the question closest to the child's level, avoids repeats, and records results against the question's skill like any other game. |
| Worlds & games | Edit titles, taglines, objectives, descriptions and spoken how-to text; publish or unpublish worlds (except the first) and games; reset any of it to the built-in default. |
| Skills | Edit titles, objectives, age bands and prerequisites. Prerequisite loops are blocked. |
| Assets | Upload images (PNG/JPEG/WebP/GIF ≤ 1 MB) and audio (MP3/OGG/WAV/M4A ≤ 2 MB). Files are checked by their byte signature, so SVG, HTML and renamed files are refused. Stored in IndexedDB. |
| Performance | Plays, completion, first-try accuracy, hint rate and time per game across all players on the device, without names. Games are flagged as possibly too hard, too easy or abandoned once they have 5 plays. Also shows frame rate, storage used and offline readiness. |
| Reports | Children can report a problem from the pause menu (too hard, broken, confusing, other). A report holds the game, level, reason and age band only. Admins resolve, dismiss or reopen them, with a note. |
| Publish | Export or import content packs (JSON). Import drops unknown ids, trims text, and unpublishes questions that fail validation. |

Edits are overrides on top of the shipped curriculum, so deleting the content store restores the defaults.

### Parent privacy controls (Phase 5)

- Optional 4-digit **parent PIN** that replaces the maths question. It is salted and hashed, and
  5 wrong tries lock it for a minute. *Forgot PIN* asks two harder maths questions.
- **Data retention**: keep game history for 30 days, 90 days, 1 year or until deleted. Older
  sessions are removed on launch; skill levels and rewards stay.
- Export, per-child delete and delete-all, as before.

### Security rules (ready for Phase 6)

`firestore.rules`: parents read and write only their own children's profiles, settings and
sessions; sessions are append-only with validated fields; skill progress and rewards are written
only by Cloud Functions; content collections are readable when signed in and writable only by
accounts with an `admin` custom claim; reports can be created by parents and read only by admins.
`storage.rules`: only admins upload, with the same file-type and size limits as the app.

## 11. Cross-platform (built — Phase 6)

| Platform | How | Offline |
|---|---|---|
| Web | Static build (`dist/`), any HTTPS host. CSP added at build time; fonts self-hosted (no third-party requests). | Service worker precaches every file on first visit. |
| Android | Capacitor 8 app `com.tgopinath.mathverse`, files bundled in the APK/AAB. Adaptive icon, branded splash, back button (goes back; leaves on home screens), audio pauses in background, Android backup disabled for child data. | Always. Progress is mirrored to native storage, so an OS cleanup of WebView data can't erase it. |
| iOS | Capacitor 8 (Swift Package Manager, no CocoaPods), same bundle, app icon and splash, safe areas. | Same as Android. |

**Sync** (`src/lib/sync.ts`, `src/lib/firebase.ts`): parents sign in with email and password
(children never do). The device merges its data with the cloud copy and uploads the result:
- sessions are combined, so no finished game is lost
- deletions apply everywhere
- each skill keeps the record with more evidence
- stars keep the best, and stickers are combined
- the PIN never leaves the device

The first account sign-up asks the parent to confirm they are the child's parent or guardian.
Data lives at `users/{uid}/mathverse/family` in the shared **gopinath-apps** project. Admins publish content packs to `mathverse/content`, and families pick them up on their next sync; that rule isn't deployed yet (see docs/RELEASE.md §3).
Sync turns on only when the build has `VITE_FIREBASE_*` config (now set in `.env.local`); without it the app is local-only.

## 12. Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 Foundation | Architecture, design system, companions, navigation, child profiles, parental gate | **Done** |
| 2 Core learning | Number Forest, Addition Village, Subtraction Mountain, 8 games, game framework | **Done** |
| 3 Full universe | All 10 worlds, 35 games (Fraction Wall and Story Time added later), 43 skills, Phase 3 art (objects, shapes, play money, draggable clock) | **Done** — recorded narration and Tamil/Hindi text for the new games still to do |
| 4 Learning intelligence | Skill tracking, adaptation, recommendations, curriculum map | **Done (local)** |
| 5a Parent dashboard | Time, accuracy, mastery, trends, recommendations, limits, privacy controls, parent PIN, data retention | **Done (local)** |
| 3b Content polish | Recorded voice packs, Tamil/Hindi strings for the 25 new games, educator review | Next |
| 5b Admin CMS | Question bank (7 answer types), Bonus Challenges, world/game/skill editor, assets, performance, reports, content packs, security rules | **Done (local)** — cloud publishing and admin accounts arrive with Firebase in Phase 6 |
| 6 Cross-platform | Capacitor Android + iOS apps, offline web (precached service worker), native storage mirror, sync engine + Firebase adapter, release tooling | **Done** — cloud sync is switched on by adding your Firebase project config |
| 7 Production | QA matrix, security audit, store listings, CI/CD, monitoring | Later |

## Word Garden, Grade 5 and videos (added December 2026)

- **Word Garden** is the 11th world and is marked `free`: it is open from the start and does not
  count towards the star path, so reading sits alongside maths instead of behind it.
- **Grade 5 fractions and decimals** live in `src/games/gen4.ts` (exact maths) and `grade5.tsx`.
- **Videos** are rendered by `tools/videos/render.mjs` (needs Google Chrome and `playwright-core`).
  It draws `scenes.js` on a canvas, records MP4 (H.264 + AAC) with MediaRecorder, fixes the MP4
  header durations (`fixmp4.mjs`), and writes posters, WebVTT captions and `src/data/videos.json`.
  The service worker leaves `.mp4` requests to the network so range requests and seeking work.
- **Live tutors** are not built: they need real people.
