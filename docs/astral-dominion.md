# Gemstone Dynasty — Local Preview
Original Renaissance gem-merchant engine-building game. Two to four people share a device. The old Astral Dominion link remains valid, but the library links to #/games/gemstone-dynasty.

- 90 original development cards in three categories: mines, workshops and guilds. 10 nobles with independent requirements.
- Select individual gemstones from the bank; undo by clicking a selected token, clear, and confirm. Select up to three different available colors, or two matching colors when the bank starts with at least four. Gold cannot be collected directly.
- Reserve up to three developments, either from the visible market or the top of any nonempty tier deck, and receive one gold if available; there is no gold exchange action.
- Inspect a development to see the gems required or payable after discounts, then buy or reserve.
- Select surplus tokens individually and confirm returns. A single eligible noble joins automatically; choose among several.
- 15 victory points trigger the last round; score then fewer purchased developments determine rank. If all players are forced to pass consecutively with no intervening action or noble award, the match ends in a stalemate and ranks are calculated normally. The final round always finishes at its normal boundary.
- Minimalist icon-based cards with 18 original motifs and five color variants; individual names and cost vectors. Original deck is not a duplicate of a commercial card set. The 40/30/20 distribution has not undergone full balance benchmarking. No bots. Local matches remain ephemeral; online rooms use the shared SQLite lifecycle.
- The pure engine implements GameEngine and is separate from React; Online play uses the shared connection and dispatch controller.
Tests: npm run test:framework; npm exec -w web -- vitest run src/app/games/astral-dominion; scripts/qa/astral-demo.py.

## Custom development cards
The 90 development cards are stored individually in [tier1.json](../apps/web/src/app/games/astral-dominion/cards/tier1.json), [tier2.json](../apps/web/src/app/games/astral-dominion/cards/tier2.json) and [tier3.json](../apps/web/src/app/games/astral-dominion/cards/tier3.json). The engine validates the JSON and uses it directly. See the [editing guide](../apps/web/src/app/games/astral-dominion/cards/README.md).

### Custom balance pass
Each bonus color has 8/6/4 cards. Per-color PV distributions: tier 1 has seven 0 PV and one 1 PV; tier 2 has two 1 PV, three 2 PV and one 3 PV; tier 3 has one 3 PV, two 4 PV and one 5 PV. Tier 1 costs remain unchanged (3–6 gemstones). Tier 2 and 3 use the supplied revised cost configurations (5–8 and 7–14 gemstones respectively). This is an initial balance pass, not a verified competitive balance; playtesting is required.

## Editable nobles
The ten noble conditions are stored in [nobles.json](../apps/web/src/app/games/astral-dominion/cards/nobles.json). Each awards 3 PV; thresholds use permanent bonus counts. Existing noble names, IDs, artwork and acquisition rules are unchanged.

Face-down reservations decrease only the chosen deck (not the visible market), share the three-card limit, and keep the card hidden from opponents in engine views. The market is displayed tier 1, tier 2, tier 3.

Original gemstone imagery uses a compact WebP sprite: brilliant diamond, oval ruby, cushion sapphire, step-cut emerald, glossy onyx and gold coin. All gem controls and card costs use the same art.

## Mobile board
On screens up to 760px, the sticky turn/navigation bar jumps to market, gems, reserved cards and nobles. The current player's resources stay expanded; other players' scores remain visible and their resources can be expanded together. Mandatory token returns and noble choices navigate to their relevant panel. Card illustrations, portrait sizes, vertical costs, data and engine remain unchanged; each market row is horizontally scrollable.

## Language and reduced clutter
The EN/VI switch is available during setup and play; preference is stored locally. Switching languages preserves the current match and player names. The board shows compact status labels and required return counts; detailed rules and the event log are expandable. Card and noble proper names remain unchanged.

## Online Preview integration
The canonical route is #/games/gemstone-dynasty/online. Reuses RoomEntry, WaitingRoom, useRoomConnection, dispatchMatchAction, MatchResults, PersistentSeatRooms and registerSeatSocket. Supports 2–4 humans, private/public rooms, versioned actions, resume, and a separate gemstone_rooms SQLite table. A player who explicitly leaves or disconnects for 60 seconds forfeits; the match ends with other players ranked normally. No bots or automatic takeover. The server derives private views and available actions, rejecting stale or off-turn commands; multiple returns are atomic.

Deploy the Node 24 Socket.IO backend separately in an isolated Preview environment with its own ROOM_DB_PATH and exact WEB_ORIGINS. Set VITE_GEMSTONE_SERVER_URL on the frontend Preview only. Without this setting the hosted board does not advertise online play; local QA uses localhost:3001. Never use the production backend for Preview QA. After npm ci, run npm run build:gemstone -w @boardgame-hub/server and npm run test:gemstone -w @boardgame-hub/server.


## Release · 2026-12-30

- Frontend production release: `b6d753ab67e2764106cb76e958fa8cb894c08135` on main. Vercel deployment `dpl_2dY2ZKrnyzJdmLLySxH1wStFW1hV` reached READY and the production alias was assigned.
- Entry: https://boardgame-hub-psi.vercel.app/#/games/gemstone-dynasty
- CI run [52724488836](https://github.com/munmeow/boardgame-hub/actions/runs/52724488836): full framework fast gate (278 tests), seeded Rail/Mosaic simulations (200 + 100 matches), Local browser smoke and two-client Gemstone online smoke all passed.
- Released scope: Local human play plus code for Online; the public Online mode remains disabled because VITE_GEMSTONE_SERVER_URL is not set in the production frontend. The actual Socket.IO production backend was not upgraded or tested by this release; no production room DB was modified. AI is not in scope.
- Previous frontend deployment for rollback: `dpl_BnJ92Q56M7sjMyzcfrPqKmxSkozd` (commit `dc418304f25b895bcaa50ebbae056760da951e94`).
- Reusable new-game process: [new-game-playbook.md](new-game-playbook.md).

## Render runtime compatibility fix
The Render service runs Node 22.16.0. Its build passed but runtime rejected the raw `.ts` import (`ERR_UNKNOWN_FILE_EXTENSION`) and kept the old deployment live. The server now compiles the same TypeScript engine and JSON data into `apps/server/dist/gemstone/` during `check:engine`, `prestart`, `predev` and `pretest`. The production start command imports only JavaScript; no game data or rules are changed. CI also starts the real server using Node 22.16.0 and checks `/health`. Production Online remains separately gated by `VITE_GEMSTONE_SERVER_URL`.

## Stage 7.4 — Online mobile and quick guide

Production Online was enabled by the production-only Vercel `VITE_GEMSTONE_SERVER_URL` setting and a READY deployment of the Render runtime fix. Preview remains isolated. Four independent browser tabs joined a private production room, started, reserved a face-down card (hidden from peers), collected gems and resumed after reload; the QA players then left. Stage 7.4 adds a bilingual in-page quick guide, a compact connection status and explicit retry that resumes rather than replaying moves, translated room entry/waiting controls, mobile persistent self resources, and offline player indicators. No engine/catalog changes. The server’s 60-second reconnect grace period is unchanged.
