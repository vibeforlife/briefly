# Briefly4U v5.1

See the [maintenance and product handoff](docs/HANDOFF.md). Development branch `briefly-v5.1`. The private development reader uses live public headlines from Global Voices, The Conversation and NASA. No production services or credentials are required. Anyone with access to the browser can open its local profiles.

## Start locally

Use Node 22.12+ or 24 and npm on Linux. From the repository root run

```sh
npm ci
npm ci --prefix worker
npm run dev
```

Open the Vite server at port 5173, path `/briefly/`. The live reader uses a browser-local device profile. Alex is a fixture profile. Vite retrieves publisher metadata server-side, caches feeds for 30 minutes and never substitutes test stories on failure. Behind an environment proxy use Node 24.5+ and `NODE_USE_ENV_PROXY=1 npm run dev`. On the shared cloud machine, set `export npm_config_cache=/workspace/.npm-cache` before installation if the home cache is unwritable.

Use the reading mode selector to compare Latest, Pinned first and Daily briefing. Select Palestine & Israel under topics. Follow a story, bookmark another, and add a private note under Source & reading options. Create a family, copy the group ID and invite Sam. Sign out, choose Sam and accept using that ID. Preferences persist in this browser's local storage, separately from emulator accounts. Headlines open the original article in a new tab. Use Mark read to change reading status. Local data is unencrypted. Never enter real family details.

## Verify

```sh
npm run check
npm audit
npm audit --prefix worker
# With npm run dev serving live headlines
python tests/live.py
# For deterministic tests start npm run dev:fixtures -- --port 5174 --strictPort in a separate terminal
python tests/browser.py
```

The combined check runs strict Worker TypeScript, frontend TypeScript and Vite build, ESLint, Node tests and a Wrangler dry run. Wrangler uses a local writable config path and disables metrics. The browser script needs Python Playwright and Chromium on PATH, or Playwright's installed Chromium. It creates a temporary browser context and rejects off-origin requests. Use `npm run preview -- --host 127.0.0.1` for a local build with live feeds. The built reader refuses non-loopback hosting. No deploy step is required or authorized.

## Isolated Firebase

With a trusted Firebase CLI, Java 21 and emulator binaries available, run these in separate terminals. The project ID and endpoints are fixed in code. Do not substitute live credentials.

```sh
firebase emulators:start --project demo-briefly --only auth,firestore
VITE_EMULATORS=true npm run dev
npm run test:rules
```

Stop the ordinary dev server first. Use the local Google popup or the test sign-in link printed by the Auth emulator. The rules script creates disposable anonymous emulator users and exercises actual rule decisions on fresh document IDs. It deliberately fails if emulators are absent. The default browser test uses local profiles, not this mode.

## Review documents

- [Providers, sources and operating limits](docs/providers.md)
- [Security assessment and migration runbook](docs/security.md)
- [Feature matrix, results and continuation checklist](docs/status.md)
- [Original v2 roadmap](docs/v2-roadmap.md)

## GitHub Pages

Run `NODE_USE_ENV_PROXY=1 node_modules/.bin/tsx dev/audit.ts` to fetch the directory, then `npm run build:pages` and `python tests/pages.py`. The smoke test serves local files at a simulated Pages origin. The Pages workflow builds a static feed on pushes to main, by manual dispatch from main and on an hourly schedule. Refresh reads the published snapshot. A fresh upstream fetch requires another build. A failed publisher is isolated. The Pages edition checks 87 publishers plus NASA and stores reader data in the current browser. It does not access the old shared Firestore records, offer account sync or enable family sharing. The standard development build still blocks remote hosting.

## V3 reader

Latest and For you group possible matches by headline similarity. Compare coverage shows the publisher links. Radar compares dated headlines available in the current edition across two 24-hour windows. It cannot measure events outside that sample. Briefing duration assumes one minute per selection. Adjust publisher preferences under Source & reading options.

The installed reader caches static application files only. Saved headlines and notes remain in the same browser profile as v2. Reading a publisher article needs an internet connection. Production retains local profiles. Authentication, sync and invitations remain isolated to the development environment. No production Firebase credentials, rules or data are deployed by Pages.

## V5 reader

Open Editions for the morning paper, calm edition, photo essay, Sunday magazine and more. Use the three dots under a story for Focus. Tap a headline to open the original reporting. Swipe right to bookmark and left to dismiss for this session. Settings restores dismissed headlines. Reading habits and the country watchlist stay in the browser. Voice playback requires a local English speech engine.

Country labels describe publisher markets. Name mentions, coverage gaps, possible follow-ups and the calm selection rely on headline matching within the available edition. They can miss stories or produce unrelated matches. The dashboard uses the latest 150 marked stories. The wire and investigative control uses publisher categories because ownership data is unavailable.

After building Pages, run `python tests/mobile.py` with Playwright and Chromium installed. It checks touch targets, gestures, watchlists and shortcut routes using the local build. The [390px mobile screenshot](docs/v5-mobile.png) shows dark mode with external images blocked. Rebuild launcher artwork with `node dev/icons.mjs` on Linux with Chromium at /usr/bin/chromium.
