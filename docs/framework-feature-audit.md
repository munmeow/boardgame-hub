# Framework V5.2.2 — Feature ownership and duplication audit
Date: 2027-01-02 · Baseline: `3c57e1ee469b6c8349e15aded525771fe4bfd6c6`

## Evidence and scope
Read the source tree at the exact baseline, including 193 source/document/package files, six lobby and match integrations, core registry, workspace engine exports, room stores, connection/socket lifecycle, public directory, settings, audio and results. GitHub Actions: Framework Compliance, Astral Dominion Demo, The Last Moon Engine completed successfully. Vercel Production READY and Render live at the baseline SHA. This is static ownership/overlap review, not exhaustive UI, dynamic feature or gameplay QA. Do not claim that a successful import check proves no duplicate logic.
 
## Single owner map — read before implementing or migrating a feature

| Capability | Existing owner (extend here) | Consumers / allowed adapter responsibility |
|---|---|---|
| Game ID, routes, capacity, online protocol, session key, code length | packages/game-core/src/registry.ts | App.tsx renders game-specific screen/cover; do not create another registry |
| Public room list/filter | room-lifecycle-policy.mjs → RoomLifecycle.publicLobby; server public-room-directory.mjs | RoomEntry (per-game list) and Hub PublicRoomDirectory (cross-game list) are distinct views of the same provider; do not add another room store |
| Public join + saved room | online/publicRoomJoinIntent.ts, ResumeRooms.tsx, PlayerProfile.tsx | One-shot join intent, session key derived from registry; do not auto-create missing rooms |
| Lobby layout and input | OnlineLobbyFrame, RoomEntry, WaitingRoom, InviteDialog | Game theme and game-specific setup extension only |
| Ready / Start / Leave / Bots | game-core/lobbyPolicy.ts, LobbyActions.tsx; server RoomLifecycle.readiness | Server authoritative; extra checks (e.g. Moon deck) compose with readiness, not another readiness policy |
| Connection and ACK / reconnect | useRoomConnection, roomConnection, roomProtocol, connectionEpoch | Thin hook per game allowed; protocol mappings for Abyss/SPL already exist here. No extra socket or resend path |
| Server request handling | room-seat-socket.mjs, room-request-binder.mjs, request-limits.mjs | Canonical handlers or existing explicitly allowed wire maps; retain schema/security differences |
| Membership, host, snapshot | room-lifecycle-core.mjs, room-lifecycle.mjs, room-lifecycle-policy.mjs, RoomSnapshots | Store owns game transitions, projection, expiry/clock policy; do not create new persistent table or second room map without approved reason |
| Bot jobs | bots/worker-pool.mjs, bots/room-bot-jobs.mjs | Game decision/scheduling policy differs; stale guards, cancellation and cleanup must not fork casually |
| Engine | packages/<game-id>/src or existing Gemstone engine.ts (compiled for server) | Only one authoritative rule implementation, no copy into frontend; GameEngine adapters normalize interface without changing rules |
| Local/online dispatch | online/matchController.ts | Online server only, Local engine only; a dedicated screen with a single mode may directly dispatch one path |
| Dialogs / feedback | CommonDialogs.tsx, useControlledDialog.ts, ConnectionStatus, roomErrorText | Game-specific copy, context and layout allowed |
| Match settings, sound, motion | experience/preferences.ts, gameSound.ts, Sound listener, MatchExperience.tsx, experience/BoardMotion.tsx | Game-specific hand sort, bot pacing, narrator and ambience settings remain separate; no competing global volume/motion/sound stores |
| Turn and activity | TurnNotice, TurnClock, MatchInfo (combined/activity), useObservedMatchEvents, useConfirmedActivity | Game-specific confirmed events, phase clock, timing and board animation remain separate; no extra equivalent timer/log widget without explicit rationale |
| Results / rematch | MatchResults.tsx, matchActionPolicy.ts, engine results | UI displays authoritative result; per-game breakdown and final recap allowed |
| Match history | experience/history.ts (legacy Rail/Mosaic only where enabled) | Do not add archives to other games; active recovery snapshot is not a history record |
| New-game integration | scaffold-game.mjs, framework-registration.mjs, framework-compliance.mjs, standards/06 and 07 | Register existing components and owners before implementation; no duplicate scaffold or gate |

## Findings and actions

| ID | Finding (source evidence) | Disposition |
|---|---|---|
| D01 | Abyss frontend retains 13 real engine/bot/types/rules source copies under games/deep-sea-adventure; corresponding package modules match after normalizing .js/index import suffixes. The actual sampled Local and Online components already import package exports. | FIXED CODE: replace old paths with pure compatibility re-exports (do not alter engine). Extend existing CI gate to reject a second implementation in 21 known Abyss/Rail/Mosaic compatibility files. QA pending on this commit. |
| D02 | RailOnlineLobby and MosaicOnlineLobby nearly repeat view assembly, GemstoneLobby similar; PrivateRooms and OnlineSPL hand-build a lobby heading already provided by OnlineLobbyFrame. All six already use RoomEntry, WaitingRoom, LobbyReadyLeave, LobbyStartButton and lobbyPolicyFor. | P1: reuse existing frame and extract shared adapter/presenter only where repeated mapping is identical. Do not build replacement lobby; preserve SPL/Abyss saved-session warnings, game-specific labels and custom deck controls. |
| D03 | Five timed online lobbies repeat [0,30,45,60,90,120]; codeLength and several invite paths also hardcoded although registry provides metadata; server has TURN_SECONDS. | P1: one shared metadata/turn option source, retain current policies and invite URLs. Avoid making Moon's phase clock a selectable turn timer. |
| D04 | All six already use useRoomConnection; roomProtocol.ts already normalizes Abyss/SPL event names, payload and ordering. V5.2.1 also unified registerSeatSocket and PersistentSeatRooms; the two explicit wire maps still implement different handlers. | P1: migrate only remaining equivalent operations through existing canonical handlers, with wire translation; do not recreate transport, session, ACK, rate limits or add a second normalizer. Keep old wire until actual client/room compatibility evidence. |
| D05 | Abyss OnlineGame renders both MatchInfo events and inline ActionLog from room.log. TurnDetails.TurnTimer and TurnClock both tick, but have distinct anchoring/formatting. | P1: choose one log surface with owner UX; consider extracting timer calculation, not merging phase clocks or animation holds. Preserve activity visibility. |
| D06 | MoonWaiting computes a deck-aware start hint with lobbyPolicyFor, SeatStatus independently computes guest readiness and says host can start despite an invalid/unapplied deck. | P1: single deck-aware start hint; SeatStatus displays connectivity/takeover only and, if needed, a count derived from shared policy. Do not modify deck rules or server authorization. |
| D07 | SPL Experience.tsx still serializes sound and motionSpeed in per-game hand settings; Local and Online consumers already override sound with shared preferences, Local also overrides motionSpeed. | P2: remove obsolete duplicate persisted fields only after checking migration; preserve hand sort and local bot delay. Don't add another sound/settings control. |
| D08 | Rail/Mosaic/SPL/Gemstone publish per-seat projections and each has sweep/close timer cleanup wrappers, while worker/job pool is shared. Moon has private phase events and different store lifecycle; Abyss uses room broadcast of public state. | P2: consolidate mechanics through shared safe per-view publishing and teardown helpers only where equivalent; keep each authoritative private projection, TTL, grace period, timing, and scheduler policy. |
| D09 | game-adapters/src exposes four GameEngine adapters; runtime server room implementations call engine functions directly, and adapter projections exist alongside room views. | P2: inventory contract consumers and preserve visibility differences; align equivalent projection/legal-action logic only after verifying output schema and privacy, not by replacing views wholesale. Gemstone/Moon use their own GameEngine contract. |
| D10 | Older Phase 4/5 docs describe earlier partial migrations; V5.2.1 is the current baseline. | FIXED DOCS: label historical docs and link current contract; update current handbook/playbook cross-reference. |

No duplicate implementation found in reviewed canonical public directory ownership, global connection controller or core readiness policy. Thin wrappers and defense-in-depth client parsing plus authoritative server validation are **not** duplicates to delete. Shared results/board controls already provide flexible primitives; game-specific recap, hidden information, phase timers and deck interaction are not generic replacements.

## Mandatory pre-change review
1. Identify existing owner and current call sites (both modes, client/server and tests).
2. Classify as use existing / extend existing API / new capability. Document why before adding files. If two implementations are found, select canonical owner before migrating.
3. Map expected state, inputs/outputs, event/revision, localization, accessibility, privacy and storage. Verify semantic equivalence, not just similar names/appearance.
4. Use one authoritative mutation/clock/state path. UI preview is not server authority; client-side validation is not a replacement for server validation.
5. Preserve legacy routes/session keys/snapshot schema unless migration explicitly approved; mark old wrapper deprecated, remove only after all consumers migrate. Never introduce a new legacy compatibility mapping.
6. Record changed consumers and rollback. Run existing CI unchanged; manual/isolated regression according to owner request. Do not remove test or claim a feature compliant simply because file imports owner.
7. Update owner map/standard if a genuine reusable capability is added. No standalone copies of existing primitive.

## Follow-up order
D01 first (mechanical re-exports and guard); D02–D04 next (lobby/metadata/wire without changing rules); D05–D06 after UX and state mapping review; D07–D09 only once per-game policies and compatibility are explicitly accounted for. Do not schedule an open-ended rewrite of games already delivered. QA remains separate from code implementation.

## V5.2.3 implementation (2027-01-02)
Baseline `9d36c3fe` passed all three GitHub Actions workflows. This increment implements the following audit items:
- D02/D03: Rail, Mosaic and Gemstone use the same SeatLobbyContent composing existing RoomEntry, WaitingRoom, LobbyActions and lobbyPolicyFor. Abyss, SPL and Moon keep special actions/setup but all use OnlineLobbyFrame and useLobbyEntry. Game metadata, invite route, code length, limits and one TURN_SECONDS constant come from game-core; Moon still has no selectable turn clock.
- D05: Abyss exposes its existing public action log in MatchInfo only; removes the duplicate in-table details. TurnClock and the Abyss seconds display share remainingSeconds/useCountdownSeconds, retaining each clock anchor and formatting.
- D06: MoonWaiting is the sole deck-aware readiness/start feedback; SeatStatus only reports connection/takeover. No deck or engine rule change.
- D07: SPL saves only hand sort and local bot delay; sound/motion remain in global preferences. Rail/Mosaic/Gemstone consume gameSound directly rather than importing the SPL experience module.
- D08 partial: publishSeatViews handles per-recipient private projection for five namespaced games. Abyss keeps its public room broadcast. Timers, pump, expiry and bot policies remain unchanged. Moon chat/configure register as extraActions on the shared seat binder, preserving existing event names and ACKs; the common request rate limiter and member validation now apply too.
- D04 partial: canonical extension registration avoids separate per-game connection listeners. Existing Abyss/SPL wire maps remain; do not remove compatibility until their distinct mutation contracts and old-client behavior are covered.
- D09 remains review-only: differing adapter/view formats must be compared before consolidation. Do not alter hidden information or scoring just to reduce LOC.

Added regression cases for lobby routes/countdown, private projection delivery and extra-action authorization/idempotent publication. New CI and production status pending; no manual tests run. No new storage keys, gameplay modes or DB schema introduced.


## V5.2.4 implementation (2027-01-02)
D04: Abyss/SPL operation maps now extend one canonical socket handler pipeline rather than register parallel handler sets. D08 partial: common entry and mutation publication; per-game transaction, public/private projection, timer and bot policy remain distinct. `wire.adapt` may translate old event names, ACKs or store signatures but must not add a second socket listener. Existing compatibility flags are not retired until client protocol migration and regressions. Regression cases cover old aliases, ACK, authorization and one mutation/publication. No gameplay changes. Manual QA not run.


## V5.2.5 implementation (2027-01-02)
D04: retire both wire compatibility flags: one namespace/event/ACK/payload contract, no `wire.adapt`, no frontend protocol-specific branches. Game-specific operation hooks preserve persistence, authorization and hidden-card projection; match/revision are canonical while engine/storage fields remain internal. Existing saved credentials migrate once, old tabs need reload after coordinated rollout. D08 bot timing/scheduler policies unchanged. CI guards no wire exceptions and covers canonical socket contract and existing restart/private projection cases. Manual QA pending.


## V5.2.6 implementation (2027-01-02)
D08: `room-timers.mjs` owns keyed timer identity, scheduling replacement, cancellation, prune and shutdown. Existing `createRoomBotJobs` manages both delayed work and pending pool tickets with a single room cleanup API; five seated games share this owner. Abyss still has a distinct takeover clock using the same primitive. Last Moon keeps its phase/AI sweep; no forced common turn policy. Tests guard stale callbacks and room deletion. No new duplicate clocks or gameplay rules. Responsive and accessibility feature redesigns are excluded from the approved roadmap; retain individual board layouts and only fix concrete defects.


## V5.3.1 implementation (2027-01-02)
New experience capability: `GameQuickStart` moves and reuses existing library guides for in-match Rules; GuideTrigger is the shared entry presentation, not an alternate rule source. Existing global toolbar plus SPL InTableSettings are the only mount points. TurnNotice remains the only turn eligibility/sound/toast owner; pageTitle owns route title plus generic hidden-tab attention with owner-scoped cleanup. Existing RoomNotice/sharedRoomErrorText and SPL status render improved canonical action feedback. No second alert store/transport, no rule copy duplication, no changed board layout or new accessibility project. Existing MatchResults remains owner for future recap.


### V5.3.2 — Shared match toolbar

- `App` owns exactly one `MatchToolbar` (Rules → Sound → Settings → Fullscreen) using `GameQuickStart`, the existing audio listener, match preferences and fullscreen control. Shared visual format lives in `ui/match-experience.css`.
- Normal games render at the hub header; fixed boards provide a dock ref through `createToolbarDock`. SPL Local and Online share the same toolbar instance when entering/leaving the board; a fixed table takes precedence, and the covered hub header is hidden while SPL is playing. Do not mount another toolbar or duplicate controls. Hand settings, private phase information, game actions and board-specific responsive layouts remain game-owned.
- Regression target: V5.3.1 browser smoke found SPL's header Settings intercepting the in-table Rules click at 390px. The automatic smoke checks one toolbar, stable node identity across the lobby/match transition, dock location for SPL, and Rules/Settings interaction at 390px and 1440px. CI result is recorded by the workflow, not assumed.


### V5.3.3 — Public match information

- Reuse `MatchInfo` as the sole public information dialog. Combined mode (Abyss, SPL, Rail, Mosaic) displays player inspection and action log; `mode="activity"` (Gemstone) uses the same dialog and renderer without repeating its existing public player inventory. The old standalone `MatchActivityLog` is retired, not wrapped.
- Rail previously displayed the same history inline and in MatchInfo. The inline copy and its unused CSS are removed; the existing local/server history remains available in MatchInfo. Preserve the board, own destination tickets and authoritative game rules.
- `PublicMatchEvent`, `recentMatchEvents`, `appendMatchEvent` and `MATCH_EVENT_LIMIT` define the existing newest-first, 50-entry presentation/observation limit. Abyss local and observed SPL/Mosaic events share append/deduplication; authoritative game logs keep their existing producers and storage policies. No match archive is added.
- SPL local and online project only public counts through `splPublicPlayers` (hand count, captured count, trophies). Hidden card faces and claims are excluded. The Last Moon is explicitly `private-phase`: preserve the seat-specific private role/observations and discussion; never pass hidden roles, votes, chat or night actions to a public log or introduce a duplicate generic inspector.
- Compliance manifest records the mode for all six games; regression covers both shared modes, count-only SPL projection, capped/deduplicated events and one dialog at each online match viewport. V5.3.2 follow-up commit `fc33e8c1` passed the three CI workflows; V5.3.3 requires its own CI result.


### V5.3.3 follow-up — Gemstone Combined

Per project owner decision, Gemstone now uses `MatchInfo` combined mode in both local and online games. Five score-based games use combined mode; The Last Moon retains its private-phase UI. The shared activity-only mode remains an optional presentation for a future reviewed game, not another dialog or an active Gemstone path. `gemstonePublicPlayers` exposes public VP, total gems, purchased/reserved/noble counts, gemstone counts and permanent discounts; online reserved counts come from `sealedCount` rather than the redacted `sealed` array. Never render reserved card identities or faces. Existing collection inspection, inventory, log, engine and board layout remain unchanged.


### V5.3.4 result-system review — no broad replacement

Reviewed actual Local/Online result call sites and existing shared owners after V5.3.3 (all three CI workflows passed before the follow-up). All six games already render through `ui/MatchResults.tsx`. The game-specific result payload/UX must not be flattened to a generic score table.

| Game | Shared result usage | Distinct content/flow to preserve |
| --- | --- | --- |
| Abyss Relay | Local/Online both call ScoreBoard; MatchResults, RankMark, host policy | Per-dive reveal followed by final trophy/confetti, recovered treasure tiles, compareScores tie policy, Next Dive and Rematch |
| Salt, Pepper, Lime | Local/Online both call SharedResult; MatchResults, ResultHeading, RankMark; online RematchControl | Inline result with board still visible, trophy/victory conditions, captured/hand/statistics columns |
| Rail & Ticket | MatchResults, ResultHeading, RankMark, ResultsActions, host policy | Route/ticket penalties and bonuses, clickable longest-trail inspection, waits for sequence before showing results |
| Mosaic | MatchResults, ResultHeading, RankMark, ResultsActions, host policy | Wall score and row/column/color bonuses, score animation, final board |
| Gemstone Dynasty | MatchResults, ResultHeading, Standings, ResultsActions, ScoreBreakdown, ScoreComposition, host policy | VP sources, tie note/forfeit/stalemate, delayed final presentation after motion |
| The Last Moon | MoonResults uses MatchResults and ResultsActions; shared host policy; MoonRecap | Team winners/no winner (not a ranked tie), revealed roles, votes, swap recap; native modal reopens from board |

**Decision:** no new result component, generalized result adapter, mandatory standings table, common victory animation or rewritten result flow. Each result UI uses the common shell and the relevant shared primitives. A second entry point that reopens an existing result or initiates the same host-guarded action after View Board is intentional, not parallel game logic. SPL derives displayed ranks from engine winners and totals; Abyss uses the existing compareScores comparator. These are game-owned presentation mappings, not new winner rules. If needed later, move the rank projection into those existing engines without changing outcome rules. A consistent host-waiting message for disabled replay controls is optional UX polish; do not change authorization or auto-start another match. Do not force Moon winners into ResultHeading's multiple-winner tie wording, or force score-based games' interactive breakdowns into Standings. No result-system implementation was changed by this review, and existing final-round/animation guards stay as they are. A full end-of-match browser regression is separate from the lobby/match-start smoke and was not run manually.

### V5.5.1 Local recovery / private handoff

See [six-game Local recovery inventory](framework-v55-local-recovery-audit.md). Existing active snapshot owners: Abyss Local controller, SPL Local controller and Gemstone localMatch codec. Do not confuse these with Rail/Mosaic's completed-result statistics or online ResumeRooms. Moon stays in-memory with neutral private handoffs. Safe I/O may be shared, but semantic validation, hidden-state policy, confirmed action ordering and retention remain game-owned. No new resume capability or match archive.

### V5.5.5 Local recovery and privacy — closure

See the [final capability matrix and exact CI evidence](framework-v55-local-recovery-audit.md#v555--closure-and-new-game-contract-2027-01-03). Three supported Local controllers now reuse safe I/O, storage outcome hook and RoomNotice feedback while retaining distinct codecs and commit boundaries. Moon is in-memory only with a scoped game-owned handoff; Rail/Mosaic statistics and online ResumeRooms are unrelated. No broader persistence, history or generic private inspector. Remaining manual device/reload QA is deferred; do not infer it from the online smoke. Next review: V5.6 assets/performance.

### V5.6.1 Asset and performance inventory

See [V5.6 performance audit and CI baseline](framework-v56-performance-audit.md). Hub and all six games currently share an eager entry graph, including rich guides; isolate route and guide content before optimizing assets. Preserve shared shell, toolbar/dock, room directory, modes and deep links. Moon recorded voice currently fans out 26 fetches on enable; review conditional/bounded prefetch without changing public cue timing or hidden information. Keep approved artwork and Inter VI/EN. No new shared loader or redesign in this inventory; source inventory and CI build output are not runtime measurements. Manual performance profiling deferred.
