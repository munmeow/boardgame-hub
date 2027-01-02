# Add a game to Boardgame Hub Framework V5

For the end-to-end Vietnamese project playbook, including product design, Local, Online, QA, Preview and Production, see [Cẩm nang phát triển game mới](new-game-playbook.md).

Use Node 22.13 or newer, as required by the repository. Start from a clean feature branch, not `main`.

```bash
node scripts/scaffold-game.mjs dice-starter "Dice Starter"
npm install
npm run build -w @boardgame-hub/game-core
```

The scaffold creates one private workspace inside `packages/<game-id>`. It validates the ID and display name and refuses to overwrite an existing directory, file, or symlink. It does not change the registry, frontend, online routes, or deployment. Review and commit the generated directory and updated lockfile if keeping the game. Complete the generated GDD, progress, How to Play, Test & Release and asset manifest, then move the drafts to canonical root docs/<id>.md, docs/<id>-progress.md, docs/<id>-how-to-play.md, docs/<id>-test-release.md and docs/<id>-assets.md. Complete framework-integration.json (status integrated; mode flags must match registered routes; releaseApproved only after owner approval for main), using the [standard workflow](standards/07-new-game-workflow.md) and [component specification](standards/06-shared-components.md). For an approved Online-only game, omit the local UI/route; still build a pure headless engine. Run `npm test -w @boardgame-hub/<game-id>` and `node --test scripts/scaffold-game.test.mjs` when QA is requested.

## Replace the sample rules

The starter is a playable engine contract example, not a published game: two players take turns rolling, and after two rolls each the greater total wins. Replace `src/index.ts` and extend its tests. Keep the engine pure: inject the supplied random source, return new state for changes, validate actions and actor IDs, and derive score/rank from authoritative state. Use `decision` to preserve sequential, simultaneous or automatic phases. Implement `advance` for an automatic phase; never wait for a fake player action.

Treat `viewFor` as a projection, not a copy of server state. Explicitly list visible fields and keep secret decks, hands, session references, and future RNG data out of other players’ views. Test at least malformed and off-turn actions, fixed-seed repeatability, ties, round transitions, and both secrecy and end-game conditions. A bot should consume the same player-safe view and pass the same legal-action check as a human.

## Shared typography

The web entry point loads `apps/web/src/app/ui/typography.css`. New screens inherit the locally bundled Inter family. Use the semantic `.bgh-type-*` classes or `--bgh-type-*`, `--bgh-text-*`, and `--bgh-weight-*` tokens. Do not introduce another web font or hardcode a game-specific font stack. Preserve responsive board sizing; consult the [design system](standards/02-design-system.md).

## Shared match presentation

For player inspection, last-action highlights, resource-return progress, score breakdown and responsive table fitting, use the opt-in primitives in [Shared Match Presentation](shared-match-presentation.md). Keep derivation of confirmed public events and scoring in the game adapter; do not clone Gemstone layout or rules.

## Register the game explicitly

1. Add the game definition to `packages/game-core/src/registry.ts`; keep IDs and old links stable. Update registry tests for the new routes. Do not advertise online or local launch buttons until that mode works.
2. Add an engine adapter and workspace dependency to `packages/game-adapters` if framework controllers need it. For a legacy engine, wrap it behind the same `GameEngine` contract instead of dropping its original rules or rendering.
3. Add the gameplay route, artwork and mapping in `apps/web/src/app/App.tsx`; check the hub card in both size classes. Wire match state and results to shared UI where appropriate.
4. For online play, register a namespaced server handler in `apps/server/src/index.mjs` using the existing room lifecycle and protocol conventions; keep the server authoritative. Prepare tests for the minimum independent clients defined by the game, private views, reconnect and room expiry before advertising online.
5. When QA is requested, run framework, adapter, engine and browser checks on a Preview branch. Record actual frontend/backend deployments and SHA separately from QA in the progress and test-release docs. Do not choose a production backend for new-game QA.

See the [Framework V2 roadmap](framework-roadmap.md) for the release gates.


## Framework V3 — shared infrastructure (V3.4–V3.8)

- Online registration: `onlineConfig` in `packages/game-core/src/registry.ts` is the source of truth for protocol, storage key, room-code length, server selection and directory decoration. Keep existing keys/routes stable; register the public directory provider explicitly. Hub tool visibility is not equivalent to online availability.
- Shared client: use `RoomEntry`, `WaitingRoom`, `LobbyReadyLeave`, `LobbyStartButton`, `useRoomConnection`, `ConnectionStatus`, `CommonDialog`, and semantic CSS in `ui/design-tokens.css`. Preserve game-specific visual themes through local overrides.
- Shared server: new games MUST use `PersistentSeatRooms` and `registerSeatSocket`. `room-lifecycle-policy.mjs` centralizes member lookup, host authorization, public lobby filtering and connected host candidates. Abyss/SPL now inherit RoomLifecycle and use the common request binder; their existing wire, persisted formats and reconnect/host transfer timing remain unchanged. Do not create new legacy adapters.
- Scaffold generates `packages/<game-id>/FRAMEWORK-INTEGRATION.md` as an opt-in checklist; it does not publish a game. Every online game must pass `scripts/qa/framework-compliance.mjs`; update the manifest and document any approved exception.
