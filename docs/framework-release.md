# Framework V2 · Release checklist (historical)

For current Framework V5 development and release policy, use [Framework V5](framework-v5.md), [QA & Release](standards/05-qa-release.md), and [the V5.4 audit closure](framework-v54-ux-audit.md#v546-closure-and-handoff). The branch and Preview descriptions below are historical, not the current Production state.

The framework remains on `framework-refactor`; `main`, the live frontend and the production game server are not changed by the Preview gate. Treat a compiled Vercel deployment, GitHub CI, a local socket test and a production release as four different results.

1. Run `npm ci` with the committed lockfile. Run `bash scripts/qa/framework-gate.sh fast` to build all engines and check the framework, game engines, front end, room logic, socket behavior, worker scheduling and scaffolding.
2. Run `bash scripts/qa/framework-gate.sh simulations` separately. Rail and Mosaic use fixed seeds and rotated seats; gameplay validity and conservation are the gate. Win rates are observational, not promises.
3. Compare the before/after lobbies via [isolated Chromium smoke](framework-phase3.md). Use a fresh database and disposable private rooms. Run legacy link, reload/rejoin, and per-player projection checks locally before releasing. Browser width tests are not physical phone or audio-device tests.
4. Confirm the exact Vercel Preview SHA and GitHub workflow results separately. The Preview's default backend is not assumed to be a staging service. Never use production rooms as fixtures.
5. Before production, confirm both target versions, verify the production release window and rollback compatibility, and use a controlled private-room smoke after approval. There is no SQL migration: table names/snapshot formats remain compatible. The older client will not display matches that have only been saved using the new history key; the old history itself is untouched.

Dependency maintenance refreshes the Socket.IO client chain and two tooling packages without a major-version upgrade or protocol change. Check the audit of the exact lockfile rather than relying on older Preview warnings.
