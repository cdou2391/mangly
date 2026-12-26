# Roadmap

As of 26 December 2026. This is a working list, not a commitment: the order inside each section is a suggestion, and anything can be moved or dropped. Update it when something ships (move it to "Done") or when a decision is made.

The app is a thin client of MangaPulse, so many items need a change on the server too. The **Needs** column says who or what each one waits for.

## 1. Finish what is already built

These are small, and each one unlocks something that exists but is not reaching you yet.

| # | Item | Why | Needs |
|---|---|---|---|
| 1 | ~~Publish the `v0.1.0` release~~ | **Done.** v0.1.0 and v0.1.1 are published with their APKs (see "GitHub release" in the README for how) | |
| 2 | ~~Merge and deploy MangaPulse `feat/chapter-list`~~ | **Done.** Merged to MangaPulse `main` (`f1a9348`) and deployed | |
| 3 | **Check the chapter list on both sites** | The scrapers were tested against saved copies of the pages; the WeebCentral "Show All Chapters" copy is constructed, not a saved live response. Try one title on each site, and a very long series (1000+ chapters) for the first-load time | Your phone, now that item 2 is deployed |
| 4 | **Check the stored genres** | The aliases for tag spellings came from known variants, not live data. Run the query in "Genre list check" below and add any near-duplicates that remain (each is one line plus a small migration for old rows) | You: run the SQL on the production database |
| 5 | **Try large system fonts** | Many heights are fixed (the banner, chips, buttons), so text may clip at large font sizes. Untested | A phone with the font size turned up |

**Genre list check**

```sql
SELECT g, count(*) AS titles
FROM manga, jsonb_array_elements_text(genres) AS g
GROUP BY g
ORDER BY g;
```

## 2. Next (most value for the effort)

| # | Item | Why | Needs |
|---|---|---|---|
| 6 | **Faster new-chapter alerts (server push)** | The phone checks about every 15 minutes at best, Android often delays it, and the server scans hourly. On the author's phone the typical delay between MangaPulse finding a chapter and the phone showing it was about 44 minutes (Settings → Alert delay). Push would remove the phone's part | A decision. Backend: a devices table, an endpoint, a push on each new alert. Accounts: Expo and Firebase (FCM credentials). See "If instant delivery is wanted later" in ARCHITECTURE.md |
| 7a | **Publish a release by itself on every push** | Versions already number themselves from the tags (see "Versions come from the tags" in the README), but a person still creates each release. The workflow can create the tag and release with its own token, with the commit subjects as notes. Trade-off: one release per push unless limited. Options: every push; only pushes that change app code (not docs); or a manual "Run workflow" button | Your decision on how often |
| 7 | **A proper signing key for releases** | The APK is signed with the Expo debug key, which is public knowledge. Fine for personal testing; anyone could build a lookalike that installs over it. Switching later means uninstalling first | You: create a keystore and store it as a GitHub secret; then the workflow signs with it |
| 8 | **"Mark Ch. N as read?" after reading** | Chapters open in a Chrome Custom Tab, which cannot tell the app which page you ended up on. Today progress changes only when you set it. A prompt when you come back to the app would catch most of it without a WebView | The app only |
| 9 | **Refresh genres, summary, status and cover on the hourly scan** | They are written once, when a title is first added, so a site that later changes them is never picked up. Recommendations match titles by shared genres | Backend |
| 10 | **A real "last read" date** | The Library's "Recently read" and "Read longest ago" orders use the title's `updated_at`, which changes on any edit (a rating, a status, a notification toggle), not only when you read. A `last_read_at` set when the progress changes would make them exact | Backend (a column and a migration), then the app |
| 11 | **Tap a tag to search or filter by it** | Tags now show on the title page but do nothing when tapped | The app only |

## 3. Later (features, each needs a decision first)

| Item | Notes | Needs |
|---|---|---|
| **Judge my taste** | AI verdict on your top-rated titles. The endpoint exists (needs at least three ratings); shares the 5-a-day AI limit | The app (the endpoint exists) |
| **Release timeline** | A calendar of when your titles tend to release | Probably backend work (release times per title) as well as the app; not scoped yet |
| **More like this** | "Similar to X" from a title's page. Endpoint `GET /manga/{id}/similar` exists | The app |
| **Choose which source to read from** | A title found on both sites can be read from either; the app uses the preferred one | The app; possibly backend |
| **Delete my account** | Not in the app or the API | Backend first |
| **Admin screens** | Users, scraper health, usage. The web dashboard already has them | The app; decide whether it is worth a second UI |
| **Search discovery** | The Search tab is empty until you type. Recent searches and "Popular now" / "Because you read" (the Library banner's data) would fill it | The app |
| **Library grid view** | The covers are the product; list rows show them small | The app |

## 4. Quality and operations

| Item | Why |
|---|---|
| **Crash reporting** | Today a crash on your phone leaves no trace. A small service (Sentry or similar) would show them |
| **Accessibility pass** | Colour contrast, text size and tap size are covered by tests (see "Readability rules" in ARCHITECTURE.md). Not yet done: a real screen-reader walkthrough and large-font testing |
| **Tests on a real device** | The suite runs in a simulated environment, so layout, gestures, notifications and Custom Tabs are only checked by hand |
| **In-app update check** | Sideloaded APKs do not update themselves. The app could look at the latest GitHub release and offer the new APK |
| **Design tokens and shared components** | Many font sizes, corner radii and hand-made chips and buttons. A type scale, spacing and radius scales and shared Button, Chip and Card components would stop the drift. Large, touches every screen, best done screen by screen |
| **Polish** | Haptics on key taps; a skeleton on the title page; a Settings tab icon that says "person" for a tab called Settings; read rows in Updates are dimmed, which lowers their text contrast (estimated about 3:1); a sticky action bar on the title page |
| **Keep these docs true** | Several statements here went stale before this update (sign-in "must be deployed", "planned" endpoints that were built). When a feature ships, update the README status table and this file in the same change |

## 5. Deliberately not planned

| Item | Why |
|---|---|
| **iOS** | The app is Android only (see the README); nothing is built or tested for iOS |
| **An offline reading queue** | Reading needs the site. The library, updates and recommendations already work offline from a saved copy |
| **An in-app chapter reader** | Chapters open in a Chrome Custom Tab. An in-app WebView would let the app see the page (so it could track progress by itself), but it costs more than it gives: a new native dependency, more failures on sites with bot checks, ads and pop-ups without Chrome's protections, no Chrome sign-ins, and a strict allowlist so a scraped page cannot reach into the app. Revisit only if automatic progress tracking becomes a priority (item 8 gets most of the benefit) |
| **Shared-element cover transition when opening a title** | Needs the Reanimated library and a native rebuild, and is unreliable inside a list nested in a screen |

## 6. Done so far

| Area | What |
|---|---|
| **Foundation** | Sign in, register, sign out with rotating refresh tokens; library, updates feed, search with a preview before tracking; status, rating, progress; change password; export the library (CSV or JSON); reading stats; clear read alerts |
| **Notifications** | Background check on the phone, notification tap opens the chapter, status and delay in Settings, test button, Recent alerts (when found, when notified) |
| **Library** | Search, filters, sorting, pages; recommendations banner (Similar / Popular) at the top; one NEW FOR YOU section; Pick by mood for accounts with the feature |
| **Title page** | One clear way to read (next chapter, your chapter, first, latest, the site); compact progress card; guarded "mark all read"; status list; tags; "First chapter" button |
| **Look and feel** | Splash with the wordmark; motion between and inside screens; in-app confirmation dialogs; readable colours, 12-point minimum text, 44-point tap areas; no white flash between screens |
| **Backend (MangaPulse)** | Mobile auth; clear a rating; home picks; first chapter links; one genre spelling per genre; chapter list |
| **Build** | GitHub Actions builds an APK on every push to a `claude/**` branch; a `v*` tag also publishes a GitHub release |
