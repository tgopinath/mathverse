# MathVerse — Setup and release guide

## 1. Develop

```bash
npm install
npm run dev          # web, http://localhost:5320
npm test             # 62 tests
npm run android      # debug APK → android/app/build/outputs/apk/debug/app-debug.apk
npm run ios          # simulator build → ios/App/build/Build/Products/Debug-iphonesimulator/App.app
```

Requirements: Node 20+, Android Studio (its bundled Java is used automatically), Xcode 16+.
No CocoaPods: iOS uses Swift Package Manager.

The app is fully offline. The web build precaches every file with a service worker; the Android
and iOS apps carry every file inside the app and mirror progress into native storage.

## 2. Environments

Use one Firebase project per environment: `mathverse-dev`, `mathverse-staging`, `mathverse-prod`.
Each build reads its config from `.env.<mode>.local` (see `.env.example`):

```bash
npx vite build --mode staging    # uses .env.staging.local
```

With no Firebase config the app builds as local-only (no accounts, no sync). That is a valid
release for families who don't want an account.

## 3. Firebase backend

### Current setup (done 2026-12-03)

MathVerse uses the existing **gopinath-apps** project, shared with Boost, Kalvi, Kolam and
baniantreee-admin. Firestore is in that project's existing database.

| Item | State |
|---|---|
| Web app | **MathVerse** (`1:649205795156:web:f9692e2f4531ccde8ae0c1`); config in `.env.local` (git-ignored). Every build, including Android and iOS, picks it up. |
| Sign-in | Email/password turned on (project-wide). Anonymous sign-in was already on and is unchanged. |
| Data paths | `users/{uid}/mathverse/family` (progress snapshot) and `users/{uid}/mathverse/profile` (email, consent time). Both are covered by the project's existing rule, which lets each user read and write only their own `users/{uid}/…`. |
| Content publishing | `mathverse/content`. **Not deployed yet:** the live rules deny it, so *Admin → Publish now* fails until the rule is added. Family sync is unaffected. |
| Admin role | Custom claim `mathverseAdmin: true` (separate from any other app's roles), set with `scripts/set-admin.mjs`. |

**To turn on cloud content publishing later**, deploy `firestore.gopinath-apps.rules`. It is
the project's live rules (copied 2026-12-03) plus one `mathverse/content` rule:

```bash
npx firebase-tools deploy --only firestore:rules --project gopinath-apps --config firebase.gopinath-apps.json
```

Firestore keeps one rules file per project. If you later deploy Boost's (or another app's)
`firestore.rules`, add the same `mathverse/content` block to it, or that rule disappears.

### Moving to a dedicated project

Create the project, enable Email/Password, create Firestore in `asia-south1`, register a web
app, put its config in `.env.local`, and deploy `firestore.rules` (the stricter dedicated-project
rules). Then grant editors the admin role:
`GOOGLE_APPLICATION_CREDENTIALS=key.json node scripts/set-admin.mjs editor@example.com`
(needs `npm i -D firebase-admin` and a service-account key kept off the repo).

Backups: Firestore → Disaster recovery → daily backups, 7-day retention (needs the Blaze plan).

## 4. Android (Google Play)

1. Create an upload key once and keep it safe (losing it blocks updates):
   ```bash
   keytool -genkey -v -keystore ~/keys/mathverse-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mathverse
   ```
2. Create `android/keystore.properties` (git-ignored):
   ```
   storeFile=/Users/you/keys/mathverse-upload.jks
   storePassword=…
   keyAlias=mathverse
   keyPassword=…
   ```
3. Bump `versionCode` and `versionName` in `android/app/build.gradle`.
4. `npm run android:release` → `android/app/build/outputs/bundle/release/app-release.aab`.
5. Play Console:
   - **Target audience**: ages 5 and under, 6–8 → the app enters the *Designed for Families* programme.
   - **Data safety**: collects nickname + age band (app functionality), learning progress (app functionality); only if signed in, parent email (account management). Not shared. Encrypted in transit. Users can request deletion (in-app).
   - **Ads**: no ads. **In-app purchases**: none.
   - Privacy policy URL (required) — host `docs/PRIVACY.md` content on your site.
   - Screenshots: phone and 7"/10" tablet (take from the emulator: `adb exec-out screencap -p > shot.png`).

## 5. iOS (App Store)

1. Open `ios/App/App.xcodeproj` in Xcode → target **App** → Signing & Capabilities → choose your team.
2. Set Version / Build under General.
3. Product → Archive → Distribute App → App Store Connect.
4. App Store Connect:
   - Category **Education**, **Kids** category, age band 6–8 (or 5 and under).
   - App Privacy: same answers as Play data safety; *Data not used for tracking*.
   - Kids category rules: no third-party analytics or ads (MathVerse has none); parental gate in front of the account and settings (present).

## 6. Web

`npm run build` → static files in `dist/`. Any HTTPS static host works:
- Vercel: `vercel.json` sets cache and security headers.
- Firebase Hosting: `firebase.json`, then `npx firebase-tools deploy --only hosting`.
A content security policy is added to `index.html` at build time.

## 7. CI and monitoring

`.github/workflows/ci.yml` type-checks, tests, builds the web app and a debug APK on every push.
Error monitoring is not wired in: child-directed rules (COPPA, Kids category) restrict third-party
SDKs, so add only a privacy-reviewed, child-safe crash reporter if you need one.

## 8. Rollback

- Web: redeploy the previous `dist` artifact from CI (or Vercel's "Promote previous deployment").
- Content: Admin → Publish → import the previous content pack, then *Publish now*.
- Android: halt the staged rollout in Play Console and upload the previous build with a higher versionCode.
- iOS: remove the version from sale or submit the previous build as a new version.
- Data: restore Firestore from the daily backup.
