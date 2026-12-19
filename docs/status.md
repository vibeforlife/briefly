# Acceptance record for briefly-v2

Development review only. Neither phase has full release acceptance. All verification below is local. The original branch at 47d0083 failed TypeScript on the Palestine topic, failed lint on explicit any in XML parsing and had no npm test script. Other findings included a production Firebase default, duplicate client APIs, unprotected proxy calls, reusable shared-owner helpers, immediate membership grants, duplicated topic types and no effective shared cache. The v2 branch now has one topic list and server aggregation path. Legacy production files and data have not been migrated.

## Live development update

The default Vite server now reads three public feeds. The local Chromium smoke test in `tests/live.py` checks the live listing, new tab destination with publisher navigation stubbed, and manual read state. The earlier offline results below apply to the separate fixture server on port 5174.

## Reproduction and evidence

- Node 24.22.3, Linux, clean root and Worker npm ci. Both npm audits reported zero known vulnerabilities after updating dependencies and narrowing Firebase imports. An audit is time-dependent.
- npm run check covers Worker type checking, TypeScript project build, Vite production bundling, ESLint, 20 Node tests and Wrangler dry run. No deployment. A separate local workerd run returned 403 to unauthenticated GET /feed.
- python tests/browser.py uses Chromium, 1280, 768, 375 and 320 CSS pixel widths. It checks flow and horizontal overflow, not a full accessibility audit. Test data includes fictional places and headlines and must never be cited.
- The Auth and Firestore emulator suite is prepared but unrun. The emulator artifact host returned proxy CONNECT 403. No production reads or writes were used to substitute for this check. The GitHub Actions result has not been observed.

## Feature matrix

**V** = Implemented and verified in the stated local scope. **E** = Implemented but awaiting external configuration. **P** = Partially implemented. **B** = Blocked. **N** = Not implemented.

| Capability | State | Evidence or remaining work |
|---|---|---|
| RSS and Atom extraction | V | RSS source credit, alternate Atom links, malformed XML, entities and size fixtures |
| Google News RSS, NewsAPI, GNews, NewsData.io, GDELT, Guardian | E | One mock adapter test per provider. Confirm API schemas, terms, rights, quotas and keys before activation |
| Direct publisher onboarding | B | 87 research candidates, zero authorized feeds. See providers.md |
| URL safety, exact and near deduplication, provider provenance | V | Same-source high overlap, changed numbers, different publishers and unsafe schemes tested |
| Timestamps, language, editorial type, syndication and geography | P | Publication times normalized, observation-only dates left unknown. Feed credits and configured source markets only. No assertion of independent authorship |
| Topic inference and Palestine & Israel | V | Deterministic keyword matching and browser topic selection on fixtures. English-first, not exhaustive |
| Shared cache, backoff, per-source quotas, bounded concurrency and partial failures | V | Tested with injected storage, time and transport. Stale data limited to one day |
| Private gateway and Cloudflare operations | P | Local rejection and dry run pass. No deployed binding, real account budget, distributed load test or public access |
| Client cache, cancellation, loading, empty, unavailable and stale states | P | Failure recovery and empty results tested. Expiry and cancellation races need dedicated browser tests |
| Navigation, dark/light, compact/comfortable, desktop and mobile layout | V | Chromium flow, reload, overflow checks and local desktop/mobile inspection |
| Full keyboard, contrast and assistive technology audit | P | Native controls, visible focus and labels. Screen-reader and device verification outstanding |
| Latest, daily briefing, quick catch-up, What's New, discovery | V | Date cutoff, unread limit, diverse selection and browser modes |
| Deep dive, slow news, solutions, learning | V | Behavior on fixture corpus. Heuristic modes, no generated summaries |
| Local places and local essentials | V | Local keyword selection and service-specific subset. Not an alert authority |
| Happy News and correction | V | Reload, positive and tragedy fixtures, feedback override tests. Fallible publisher and headline cues |
| Multiple perspectives and publisher diversity | V | Similarity thresholds and two-publisher fixture. Source regions do not locate the event |
| Story following, timeline, unseen coverage and unfollow | P | Follow and serialized update tested. Long-running evolving stories and cross-session unseen UI need validation |
| Keywords, topic interests, muted terms, publisher following, pinning and configurable mix | P | Keyword filters, pinning and diversity tested. All weighting extremes and combinations not covered |
| Snooze, Hide Read, graphic headline filtering | V | Browser checks and expiry tests. No image or article-body inspection |
| Bookmarks, Read Later, history, clear, saved search and notes | V | Browser reload, isolation, search presets, progress and clearing on sample profiles |
| Offline metadata | P | Local sample lists and plain-text download tested without notes. No publisher rights for offline copies or full offline app shell |
| Reading goals and weekly reading digest | V | Per-day distinct-read progress and rolling week counts. History stores the latest read per URL |
| Source directory, information panel and paywall cues | P | Research directory and metadata UI. Access heuristics cannot guarantee availability or price |
| Google and passwordless email links | E | Isolated Auth SDK path only. Emulator and authorized staging sign-in pending |
| Cross-device profiles, bookmarks and preferences | E | Firestore transaction path requires emulator verification. Conflict handling stops rather than overwriting |
| Invitation, acceptance, owner controls, revocation, removal, private and shared notes, family week | V | Local browser and policy model only. Includes denied access, single-use invitations, explicit sharing and removal |
| Firestore authorization and family security | B | Proposed rules and executable emulator tests. Actual enforcement not verified |
| Trending topics and alerts | P | In-app 24-hour topic counts and interest alerts on fetch. No background push, email or scheduled jobs |
| Device speech | P | Restricted to local voices and fictional headlines. No voice-capable device tested |
| News map | B | No verified event coordinates, and source headquarters would misrepresent events |
| Translation | B | No vetted non-AI, rights-compatible translator available |
| Production migration, release and push notifications | N | Outside development authorization. See security.md |

## Continuation order

1. Obtain authorized access to the official emulator artifacts. Run the README rules suite with fresh local project data, then test two independent emulator browser sessions including email completion, Google popup, concurrent updates and revocation while viewing. Verify private account data cannot cross sessions.
2. Review the 87 leads individually. Confirm destinations, active names, ownership, permissions, retention and primary-source classifications. Complete the provider approval procedure and load-test the private gateway with authorized samples. Keep all unverified integrations disabled.
3. Extend coverage for device speech, keyboard and screen readers, large libraries, cache races and user-controlled deletion. Verify provider-specific timestamps and language metadata against approved examples. Replace the single profile payload before scaling.
4. Review the branch diff and CI results separately. The original onboarding snapshot predates these commits. Use the repository scripts for this branch. Do not merge, publish, migrate or deploy as part of development.
