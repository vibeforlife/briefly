# Briefly4U v5.1 handoff

[Open the reader](https://vibeforlife.github.io/briefly/) · [Source](https://github.com/vibeforlife/briefly) · [Deployments](https://github.com/vibeforlife/briefly/actions/workflows/deploy.yml) · [V5 rollback](https://github.com/vibeforlife/briefly/tree/v5-before-v5.1)

## Start here next time

Production follows `main`. Fetch it first and create a fresh branch. The release branch is `briefly-v5.1`. Use the latest production commit as the baseline even if the cloud environment opens an older branch.

> Resume Briefly4U from current main. Read docs/HANDOFF.md and inspect git status first. Keep the guest reader working, preserve saved data and the existing logo, and build the next feature on a separate branch. Use free local tooling, no AI integrations and no production writes or deployments until requested. Show the test results, limitations and rollback plan.

The owner wants an account-free news reader with optional enhancements later. Guest use must work on first visit. Avoid advertising, paid infrastructure, synthetic live stories and automatic uploads of personal information. The owner previously authorized the 87-entry directory for headline and preview aggregation. Keep attribution, publisher links and image restrictions. Verify permissions for additional publishers, full text, translations, redistribution or archives. The old shared `owner` data was test data. Leave it untouched and never import it into new accounts.

## Architecture and data flow

| Location | Responsibility |
|---|---|
| `shared/registry.ts`, `dev/discovery.ts`, `dev/headlines.ts` | Publisher directory, fixed endpoints, validated homepage headings and social preview metadata |
| `worker/src/providers.ts`, `shared/news.ts`, `shared/images.ts` | Feed parsing, URL validation, topic matching, merging and image host checks |
| `dev/audit.ts`, `dev/pages.ts`, `dev/recovery.ts` | Build public snapshot, add NASA and Global Voices, reuse recent metadata and generate edition marker |
| `src/services/feed.ts`, `src/App.tsx`, `src/components/Updates.tsx` | Load the snapshot, navigate, handle failures and announce updates |
| `src/services/reader.ts`, `paper.ts`, `edition.ts`, `coverage.ts`, `desk.ts` | Preferences, ranking, topic filters, finite editions, similar headlines and grouping |
| `src/components/StoryCard.tsx`, `Desk.tsx`, `Paper.tsx`, `Edition.tsx` | Reading actions, library, player, dashboard and Radar |
| `public/manifest.webmanifest`, `dev/offline.js`, `src/main.tsx` | Installation, launcher shortcuts, public shell caching and service-worker lifecycle |

GitHub Pages serves static HTML, scripts and JSON at `/briefly/`. The production app needs neither a running Cloudflare Worker nor Firebase. Worker parsing code runs inside the GitHub build. No deployed database stores reader activity. Photos load from publishers or approved delivery hosts and may reveal the reader's IP to those hosts. Links open at the publisher. Headline matching and sentiment filters are approximate. A market indicates where a publisher is based. It does not determine where an event occurred.

## Develop and verify

Use Linux, Node 22.12+ or Node 24, npm, Chromium and Python with Playwright. Install dependencies in both directories. On the shared cloud machine use `export npm_config_cache=/workspace/.npm-cache` if needed.

```sh
git status --short
git fetch origin main
git switch -c reader-next FETCH_HEAD
npm ci
npm ci --prefix worker
npm run check
npm audit
npm audit --prefix worker
npm run dev
```

Open http://localhost:5173/briefly/ for the limited live development sources. Run `python tests/live.py` against that server. Use `npm run dev:fixtures -- --port 5174 --strictPort` in a different terminal for `python tests/browser.py`. Fixtures are for deterministic testing only. The complete live snapshot depends on publisher availability. Network policies in Cloud can block feeds that work on GitHub.

```sh
# Only when a full publisher refresh is needed
NODE_USE_ENV_PROXY=1 node_modules/.bin/tsx dev/audit.ts
npm run build:pages
node tests/quality.mjs
python tests/pages.py
python tests/mobile.py
python tests/refresh.py
node tests/accessibility.mjs
# Full engine suite on a compatible Linux runner
node_modules/.bin/playwright-core install --with-deps firefox webkit
node tests/accessibility.mjs --all
# Uses real external publisher images
node tests/images.mjs
```

Run `npm run build:pages` after `npm run check` because both overwrite `dist`. Keep the previous Pages artifact outside the repository before rebuilding. Run `python tests/upgrade.py /path/to/prior/dist` to test the service worker, installability, bookmark and preferences on a local origin. The test uses a temporary browser profile. On a real phone check Add to Home Screen, launch, safe areas, four shortcuts, notification placement and return from a publisher. Desktop emulation cannot certify every launcher or screen reader.

## Operating the site

- The deploy workflow runs on pushes to main, manual dispatch from main and a schedule at minute 17 UTC of every hour. GitHub can delay or skip scheduled runs. Check the actual timestamps in Actions, especially after repository inactivity. For a missed edition use **Actions → Deploy Briefly4U to GitHub Pages → Run workflow → main**. The reader's Refresh button only fetches the published snapshot.
- Compare `/briefly/edition.json` and `/briefly/feed.json`. The millisecond timestamp `generatedAt` records the build. The edition ID changes with ordered headline URLs and titles. A visible tab checks the lightweight marker about every 15 minutes. The delayed-edition warning starts after three hours. Refresh failures keep existing results, with retry intervals starting at 15 seconds and increasing up to five minutes.
- `directory.local` and `previous.local` are ignored build inputs. GitHub caches only public publisher metadata for recovery. A failed directory source can reuse its last successful headlines for up to 24 hours without extending the original timestamp. Dated stories older than 30 days and exact normalized long headline repeats from one publisher are omitted. Undated stories require extra scrutiny. Personal library entries are independent.
- The build requires at least 40 distinct sources and 300 stories in GitHub Actions. A major outage should leave the last deployed site serving. Check source quality before changing these safeguards. Quality warnings identify absent sources, fallback use and publishers with no images. Photo counts describe links. The Happy News browser probe checks actual decoding on a sample.
- For missing sources inspect the workflow summary, Sources screen and `dev/discovery.ts`. Verify a publisher-owned RSS, Atom, news sitemap or section link and test the final redirects, article URLs, dates and credits. Respect access restrictions. Keep the request timeout, size limits and host checks. Do not replace a broken feed with invented stories. Photo failures can reflect missing metadata, hotlink protection or an unavailable host.
- Production secrets never belong in Vite variables, feed JSON, the shell cache or repository files. Audit the root and worker dependencies separately. Keep build permissions read-only and reserve Pages write and OIDC access for deployment. Review authenticated features separately before enabling any backend.

## Rollback and release

Tag the currently verified main commit before a release. Push a reviewed fast-forward or merge a tested pull request. Check the Pages job, public URL, latest edition timestamp, bookmarks and mobile controls. Keep the Pages base path, manifest ID and storage keys stable.

To restore v5, make a new rollback branch from current main in a **clean** worktree. Inspect intervening changes first. The following restores the tracked v5 tree including deployment configuration. Use a targeted revert if newer independent changes need to survive.

```sh
git fetch origin main
git switch -c rollback-v5 FETCH_HEAD
git fetch origin tag v5-before-v5.1
git diff --stat v5-before-v5.1 HEAD
git restore --source=v5-before-v5.1 --staged --worktree -- .
git diff --cached --stat
npm ci
npm ci --prefix worker
npm run check
git commit -m "Restore verified v5 release"
git push -u origin rollback-v5
```

Review and merge into main to republish. Never force-push main. The tag restores application code. A new build fetches current headlines. Tags cannot restore deleted browser storage or undo a database migration. Keep older tags `v4-before-v5` and `v3-before-v4`.

## Future development

### 1. Optional accounts and sync

Production currently uses `Account uid="device"` in `src/App.tsx`. The live key is `briefly:v2:live:device` in localStorage on the GitHub Pages origin. Fixture keys use a separate prefix. Clearing browser data or changing origins loses access to the local profile. `src/services/profile.ts` detects conflicting saves. `empty()` and `decode()` in `reader.ts` supply defaults and validate saved metadata. Keep migrations additive and test old profiles. Never clear a profile automatically on a decoding failure.

Start with the existing emulator-only `src/firebase.ts`, `AuthGate.tsx`, `firestore.rules`, `firebase.json` and `tests/emulators.mjs`. With the Firebase CLI and Java 21, use separate terminals for the emulator and app.

```sh
firebase emulators:start --project demo-briefly --only auth,firestore
VITE_EMULATORS=true npm run dev
npm run test:rules
```

Keep guest mode as the default. Offer opt-in sync and explicit selection of what to merge. Preview conflicts, deduplicate by canonical URL, preserve both versions of conflicting notes, and keep the guest copy until remote verification. Split high-growth lists into per-user subcollections before the current single payload approaches its 690 KB client limit. Do not sync reading history by default. Isolate user keys and cancel listeners on sign-out. Test switching users, denied reads, concurrent edits, deletion and recovery. Obtain separate approval for real infrastructure, privacy policy, providers, costs, rules and migration.

### 2. Family sharing

Build on `src/services/family.ts`, `familyStore.ts` and `src/components/FamilyList.tsx`. These are prototypes behind local fixtures or emulators. Model owners, explicit invitations, membership and shared entries separately from private profiles. Share only a chosen URL, headline, attribution and optional shared note. Private notes, preferences and reading activity stay private. Require authenticated membership at the rules layer for every read and write. Add expiring, single-use invites and clear removal semantics. Test outsiders, revoked invitations, former members, forged authors and competing edits. A hidden menu is insufficient access control.

### 3. Themes and branding

Current styles load in order from `src/index.css`, `v3.css`, `v4.css` and `v5.css`. Start by consolidating color variables such as `--paper`, `--card`, `--ink`, `--accent` and `--muted`. Add a validated theme identifier to Profile and migrate `dark` without changing a returning reader's appearance. Keep Happy News as a separate content preference. Preview themes in Settings and check focus rings, 4.5:1 normal text contrast, text zoom and all layouts. Keep the five mobile actions in one row with 44-pixel touch targets.

The icon generator reads SVG paths from `src/components/Brand.tsx`. Run `node dev/icons.mjs` with Chromium at `/usr/bin/chromium`. Version icon filenames together in the generator, manifest, index and `dev/pages.ts` shell list. Preserve the manifest ID. Installed icons may update later than the app.

### Recommended order

Start with themes for a low-risk local change. Next complete optional accounts and conflict handling in emulators. Add family sharing only once authenticated isolation and revocation tests pass. Keep each milestone independently reversible.

## Happy News collection

The owner confirmed 30-day retention for headline links and publisher previews from the existing 87 publishers. NASA and new publishers are outside this retention grant. Additional sections in `dev/discovery.ts` use the same approved domains. Review the headline rules in `src/services/happyNews.ts` against actual stories and keep negative regression cases in `tests/collection.test.ts`. Personal ratings live only in the reader profile.

Production builds restore `happy.local` alongside `previous.local`. The collection retains up to 300 qualifying reports. Dated entries age out at 30 days from publication. Undated reports expire 30 days after the last successful observation. A failed source cannot renew that timestamp. The public snapshot includes only the extra entries in `happyArchive`. They appear in Happy News and stay out of regular Latest. A cache eviction starts a fresh collection. Browser bookmarks remain separate. The review workflow exercises the happy-collection branch without deploying.
