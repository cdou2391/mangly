# MangaPulse for Android

Android app for [MangaPulse](https://github.com/cdou2391/MangaPulse): track manga across MangaRead and WeebCentral and get a notification when a new chapter drops.

The app is shown to users as **MangaPulse** (the code lives in the `mangly` repository). It is a **client only**. It talks to a MangaPulse backend over HTTPS and owns no scraping, database or scheduling logic.

| | |
|---|---|
| Framework | Expo SDK 57, React Native 0.86, React 19, TypeScript (strict) |
| Navigation | Expo Router (file-based, `src/app`) |
| Data | TanStack Query over a small `fetch` client (`src/api`) |
| Auth | Bearer access token (memory) + rotating refresh token (Android Keystore via `expo-secure-store`) |
| Notifications | Background check on the phone (`expo-background-task`) + local notifications (`expo-notifications`); no push server |
| Platform | Android only |

> **Naming.** The launcher name is set by `name` in `app.json`. The Android package id (`com.cdou2391.mangly`), the Expo `slug` and the storage keys keep the original `mangly` name on purpose: changing the package id makes Android treat the app as a different one, so it could not be installed over an existing copy and would lose the saved login.

## Status

What the app does today. For what is next, see [`docs/ROADMAP.md`](docs/ROADMAP.md).

| Area | State |
|---|---|
| Sign in / register / sign out | Implemented and deployed (MangaPulse PR #20, `feat/mobile-auth`) |
| Library: recommendations banner and one NEW FOR YOU section at the top, then your titles (search, filters, sorting including by when you last read, pages of ten) | Implemented. The banner uses MangaPulse `GET /manga/home-picks` (deployed); search and paging run on the phone |
| Title page: one clear way to read (next chapter, your chapter, first, latest, the site), progress card with set-the-chapter-by-hand and a guarded "mark all read", status, rating, tags | Implemented. Opening *your* chapter and the *next* one uses MangaPulse `GET /tracked-manga/{id}/chapters` (merged and deployed; without it the page uses the links it already had). Read first chapter needs `feat/first-chapter` (deployed) |
| Updates feed (alerts and new chapters in one list), search with a preview before tracking | Implemented (existing API) |
| New-chapter notifications | Implemented (background check on the phone, no backend change). Tapping one opens the chapter; Settings shows the last check, the typical delay, a test button and **Recent alerts** (when each chapter was found and when its notification was shown). Delivery is delayed by Android, see ARCHITECTURE.md |
| Pick by mood (AI) | Implemented for accounts with the `mood_recommendations` feature (existing endpoint; shares the daily AI limit) |
| Export the library as CSV or JSON, reading stats, clear read alerts, change password | Implemented (built on the phone, or existing endpoints) |
| Look and feel: dark theme, motion between and inside screens, in-app confirmation dialogs, readable colours and tap sizes | Implemented (see ARCHITECTURE.md: Motion, Readability rules) |
| Judge my taste, release timeline, admin screens, server push | Not started (see the roadmap) |

The backend changes the app depends on are listed in [`docs/BACKEND_WORK.md`](docs/BACKEND_WORK.md).

## Installable APK

Every push to a `claude/**` branch (except one that only changes documentation) or a `v*` tag builds an APK in GitHub Actions (**Actions → Build APK**, artifact `mangly-apk`; you need to be signed in to GitHub to download it, and it comes as a zip). The build points at `https://mangapulse.corecrest.tech/api/v1` and fails if that URL is not in the compiled bundle.

**Releases publish themselves (a download link that needs no sign-in).** A push to a `claude/**` branch that changes the app is built, and when the build and its checks pass it is published as the next release (`v0.1.4` → `v0.1.5`) with `MangaPulse-<tag>.apk` and its `.sha256` attached and the commit subjects since the last release as the notes: `https://github.com/cdou2391/mangly/releases/download/<tag>/MangaPulse-<tag>.apk`. The release is made as a draft and published once the files are attached, so a run that stops half way never leaves a release without its APK. Three ways to steer it:

- **Documentation only:** a push that changes only `docs/` or `*.md` files builds nothing and publishes nothing.
- **`[skip release]`** in the first line of the last commit's message of a push (the body is not read): the app is built (the APK is a run artifact) but no release is published.
- **By hand:** *Actions → Build APK → Run workflow* builds an artifact, and also publishes it when *publish* is ticked (pick *minor* or *major* to move past a patch). Pushing a tag that starts with `v` (for example `v0.2.0`), or creating a release with a new tag in the GitHub UI, publishes that build as exactly that version.

The repository is public, so a release is public. Everything is decided by `scripts/release-plan.js` (what a run does) and `scripts/release-version.js` (the version), both tested. The APK is still signed with the Expo debug key (see below).

**Versions come from the tags.** Nobody edits a version number: `scripts/release-version.js` works it out at the start of every build and writes it into `app.json` and `package.json` inside that run only (nothing is committed back). A build from a tag `vX.Y.Z` is version `X.Y.Z`; any other build is the next patch after the latest tag (latest `v0.1.4` → builds as `0.1.5`, shown in Settings → Version). To move the minor or major, tag it yourself (`v0.2.0`; the builds after it count from there) or run the workflow by hand, pick `minor` or `major` and tick *publish*. The Android `versionCode` rises with it (`0.1.5` → `105`), which Android needs to install one build over another, and the build fails if the APK does not carry the version it worked out. The `version` committed in `app.json` (`0.1.0`) is only a placeholder for local builds.

- **Full app (default):** sign-in, library, updates (alerts and new chapters in one feed), search, settings. Needs the MangaPulse mobile auth endpoints (`feat/mobile-auth`, merged as MangaPulse PR #20 and deployed).
- **Shell:** only the splash and the empty home screen, no network. Set `EXPO_PUBLIC_SHELL_ONLY: "1"` in `.github/workflows/build-apk.yml`.

**Splash screen:** Android 12+ only lets the native splash show a small icon on a flat colour, so the artwork (`assets/splash-art.jpg`) is drawn by the app itself. The native splash is a plain dark screen that hands over to the full-screen artwork (`src/components/SplashOverlay.tsx`) as soon as it has loaded; the artwork stays for at least 1.4 s, then fades out once the session is restored. To change it, replace `assets/splash-art.jpg` (portrait, about 1080x1920 or larger; it is scaled to cover the screen, so the edges may be trimmed on tall phones). The stylised name above the beating M is `assets/logo-wordmark.png` ("Manga" in white, "Pulse" in the app's red `#FF2A2A`; a transparent PNG about 1000 px wide; it is placed against the top of the M, centred, at most 340 points or 78 % of the screen wide, and fades with the rest of the splash). If you change its proportions, update `WORDMARK_RATIO` in `SplashOverlay.tsx`.

**Signing:** the APK is signed with the Expo debug keystore. That is fine for testing. Do not distribute it, and expect to uninstall it before installing a properly signed build later.

## Run it

Requirements: Node 22+, Android Studio (emulator and SDK) or a USB-connected phone, a running MangaPulse backend.

```bash
cp .env.example .env          # set EXPO_PUBLIC_API_URL
npm install
npm run android               # builds and installs a development build
npm run dev                   # later: start Metro for the installed dev build
# add EXPO_PUBLIC_SHELL_ONLY=1 to .env to run the shell-only variant locally
```

`EXPO_PUBLIC_API_URL` must include `/api/v1`. From the Android emulator, the host machine is `10.0.2.2`. Release builds must use `https://`.

Notifications need a **development or release build** (the background task is native code); Expo Go does not include it. Delivery depends on Android's background scheduling, so test on a physical device and allow 15+ minutes.

## Commands

| Command | Purpose |
|---|---|
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Jest: API client and token refresh, plus navigation smoke tests that render the real route tree |
| `npm run check` | Both of the above; CI runs the same |

## Build and release

```bash
npx eas-cli@latest init                       # once: creates the EAS project (only needed for EAS builds)
npx eas-cli@latest build -p android --profile preview      # installable APK
npx eas-cli@latest build -p android --profile production   # AAB for Google Play
```

Notifications need no credentials. (Server push would: see "If instant delivery is wanted later" in the architecture doc.)

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — design, auth flow, notifications, security decisions
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — every endpoint the app calls, existing and new
- [`docs/BACKEND_WORK.md`](docs/BACKEND_WORK.md) — changes made in MangaPulse for the app, with acceptance criteria and where each stands
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — what is done, what is next, what is parked, and what is deliberately not planned
