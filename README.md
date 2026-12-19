# Briefly4U v2

Development branch `briefly-v2`. The private development reader uses live public headlines from Global Voices, The Conversation and NASA. No production services or credentials are required. Anyone with access to the browser can open its local profiles.

## Start locally

Use Node 22.12+ or 24 and npm on Linux. From the repository root run

```sh
npm ci
npm ci --prefix worker
npm run dev
```

Open the Vite server at port 5173, path `/briefly/`. The default local profile is Alex. Vite retrieves publisher metadata server-side, caches feeds for 30 minutes and never substitutes test stories on failure. Behind an environment proxy use Node 24.5+ and `NODE_USE_ENV_PROXY=1 npm run dev`. On the shared cloud machine, set `export npm_config_cache=/workspace/.npm-cache` before installation if the home cache is unwritable.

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

## GitHub Pages candidate

Run `NODE_USE_ENV_PROXY=1 node_modules/.bin/tsx dev/audit.ts` to fetch the directory, then `npm run build:pages` and `python tests/pages.py`. The smoke test serves local files at a simulated Pages origin. The Pages workflow builds a static feed on pushes to main, by manual dispatch from main and on an hourly schedule. Refresh reads the published snapshot. A fresh upstream fetch requires another build. A failed publisher is isolated. The Pages edition checks 87 publishers plus NASA and stores reader data in the current browser. It does not access the old shared Firestore records, offer account sync or enable family sharing. The standard development build still blocks remote hosting.
