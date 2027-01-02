# Boardgame Hub Framework V2 — migration roadmap (historical)

Current roadmap and status: [Framework V5](framework-v5.md). The V2 branch/migration assumptions below are retained as historical context, not current deployment instructions.

Base: production main at c166f71d2188c9b259ac818abfcf5237238c8d7c. All development on framework-refactor; no production switch until regression gates pass.

## Scope and invariants
Preserve rules, AI difficulty policies, artwork, layouts, public links, invitation URLs, player-specific hidden views and existing storage. Keep game-specific timing, simultaneous opening (Rail), challenge windows (SPL), automatic scoring (Mosaic), and dice/action phases (Abyss). No new gameplay features during infrastructure migration. No forced conversion to a single turn model. Prefer composition and adapters over inheritance.

| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 1 | Game registry, shared contracts, deterministic RNG | Four existing routes and invite links resolve; registry unit tests; web build |
| 2 | Move Rail and Mosaic engines into workspace packages; adapters for all four | Existing engine tests and seeded simulations unchanged; one engine per game |
| 3 | [Shared UI primitives, theme tokens, results and lobby](framework-phase3.md) | Visual desktop/mobile comparison; preserve all actions and themes |
| 4 | [Unified room lifecycle, clock, persistence and validation](framework-phase4.md) | Rail/Mosaic pilot; 60s boundary, resume, host, private views, restart, concurrency; then Abyss/SPL |
| 5 | [Unified online connection and local/online controller](framework-phase5.md) | stale replies, duplicate actions, socket replacement, reconnect and parallel decision windows |
| 6 | [Bounded bot worker pool and deterministic simulation harness](framework-phase6.md) | legal actions, CPU limits, stale-job rejection, existing AI strength preserved |
| 7 | [Animation timeline, audio, stats](framework-phase7.md) | timing parity, skip, reduced motion, reconnect; migrate legacy browser history safely |
| 8 | [Cross-game regression and release gates](framework-release.md) | clean npm ci; typecheck; all game engine and socket tests; browser smoke; simulations; preview deploy |
| 9 | [Game scaffold CLI and developer guide](framework-developer.md) | generated example game builds and passes framework contract tests |

## Phase 1
- Shared contracts in packages/game-core; no React or Node runtime dependency.
- Central metadata and routes, including legacy Rail and Abyss invite links.
- Registry-backed game library and render routing; custom covers/guides remain frontend-owned.
- RNG helper is opt-in: do not change existing engine randomness until phase 2.
- Engine interface is a proposed contract; existing engines are not yet migrated.
- Check registry tests and frontend build before advancing.

## Migration strategy
For each subsystem, introduce common primitives, migrate Mosaic/Rail as pilot, verify parity, then migrate Abyss and SPL where their rules allow. Keep legacy protocol adapters and database schemas until migration tests establish safe compatibility. Server remains authoritative; never send hidden deck/hand state or trust client clocks. Distinguish match identity from room revision and connection epochs. Use a common clock injection for boundary tests.

## Release gate
Require build and regression evidence before merging. Keep heavy simulations available separately from deployment smoke checks. No feature deletion to make tests pass. Browser tests and real Socket.IO integration required before production. Keep rollback commit and document storage compatibility.
