# Framework V5 — common room contract
2027-01-02. Six online games use the shared room lifecycle and ACK request binder. V5.2.1 extends the same persistent-seat base and socket registration to all six.

| Game | Lifecycle | Wire |
|---|---|---|
| Abyss Relay | PersistentSeatRooms → RoomLifecycle | Explicit root compatibility mapping |
| Salt, Pepper, Lime | PersistentSeatRooms → RoomLifecycle | Explicit SPL compatibility mapping |
| Rail and Ticket | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| Mosaic | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| Gemstone Dynasty | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| The Last Moon | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |

No database migration: retain existing snapshot payloads, codes, session keys, turn rules and disconnect/transfer timing. RoomLifecycle owns common membership, authorization, public directory, readiness, session lookup. Shared request binding centralizes envelope and socket rate limiting; SPL retains schema, error allowlist and IP limits. Game stores retain game-specific mutations, projection and persistence. This is a shared contract migration, not a rewrite to identical wire/snapshot formats or a visual redesign. Compliance has no backend exemption. New game scaffolding generates a draft manifest and five document templates. See [component contract](standards/06-shared-components.md) and [workflow](standards/07-new-game-workflow.md). QA evidence belongs to the actual release commit.

## V5.1 — Registration and release gate (2027-01-02)

Baseline `109dc6e`: Framework Compliance, Astral Dominion Demo and The Last Moon Engine workflows completed successfully. V5.1 makes the existing scaffold manifest enforceable for new registry entries in CI. Draft engines may remain unpublished. Before registering, complete the five root-level project documents, set the manifest status to integrated, declare actual Local/Online/AI scope, and keep routes consistent. PRs targeting main and pushes on main require explicit releaseApproved=true. This is an approval record, not cryptographic authorization or proof of QA.

The public directory provider table must cover exactly the registered online games; use one quoted game ID per line. Existing six games retain their historical manifest/document layouts and wire contracts. Their registry tests preserve per-game code lengths without requiring a fixed total count. Existing server fixtures remain explicit; add game-specific fixtures for new providers. New unit tests are included in the fast gate. Manual QA and deployment evidence for V5.1 are pending; no game, live database or protocol changes.

## V5.2.1 — Persistent seat inheritance and shared socket registration (2027-01-02)

Baseline `2f5705c4`: Framework Compliance, Astral Dominion Demo and The Last Moon Engine workflows completed successfully. Abyss and SPL now extend PersistentSeatRooms and use registerSeatSocket. The common base owns room map, snapshot store opening/loading/saving and optionally transaction rollback. A game may specify a field mapping, snapshot serialization and restore policy to preserve the exact existing table and payload. Abyss still uses RoomStore to sanitize its saved snapshots, six-character codes, atomic persistence and immediate host transfer. SPL still uses its table, eight-character codes, per-seat view, 30s grace, security validation and namespace-only replacement. No table migration, token rotation, new rule or timing change.

Shared socket registration owns the ACK binder, connection setup, current seat membership lookup, replaced-session disconnect and disconnect registration. The two existing wire maps retain event names, payload/ACK shapes, game-specific actions and existing authorization. New games must use the canonical seat handler set, not add another wire compatibility map. The compatibility flags remain until the client protocol and room mutation contracts are migrated and tested; shared registration alone does not mean protocol parity.

Next: normalize canonical lifecycle mutations and client protocol through an explicit compatibility/deprecation plan; verify both old and new clients with isolated socket, restart and browser regressions before removing wireCompatibility. V5.2.1 code implemented; new QA and production verification pending. No manual test run.

## V5.2.2 — Feature ownership audit
See [Feature ownership and duplication audit](framework-feature-audit.md). Baseline V5.2.1 is CI green and both frontend/backend deployed. This increment removes 13 redundant Abyss workspace copies by preserving import paths as re-exports only and checks 21 legacy compatibility paths in the existing compliance gate. No engine rules or live protocol changes. Remaining overlaps are prioritized in the audit; migration must reuse current owners and retain game-specific policy. Manual QA for this increment not run.

## V5.2.3 — shared lobby, presentation and private publish
See [feature ownership audit](framework-feature-audit.md#v523-implementation-2027-01-02). All six use OnlineLobbyFrame and useLobbyEntry; three canonical seated lobbies use SeatLobbyContent. Core owns TURN_SECONDS. Global gameSound owns audio cues and unlock; SPL only owns hand preferences. A single countdown hook renders the existing two clock formats; Moon's phase clock remains distinct. Five namespaced games publish player-specific views with publishSeatViews; extraActions in registerSeatSocket uses the established ACK/rate-limit/member-scoped flow for Moon chat/configure. Preserve game-specific mutation and wire compatibility. CI/manual QA and production status for this new commit are independent.


## V5.2.4 — canonical seat operation pipeline (2027-01-02)
Baseline `f6e7c15e` passed all three CI workflows. Abyss and SPL no longer configure independent socket handler sets. `registerSeatSocket` owns entry, resume, membership checks, sync, mutation, publication and leave; the two existing `wire.adapt` maps translate operation signatures, aliases, ACKs, replacement semantics and game-specific side effects. Abyss retains atomic persistence and public snapshots; SPL retains private views, validation and existing match/version checks. Compatibility flags remain until the client protocol migration and old-client regressions are complete. No new database schema, game rules or clock policy. Regression fixtures and compliance checks cover alias/ACK, membership, single mutation/publication and replacement. Manual QA not run; new CI and deployment status pending.


## V5.2.5 — retire legacy Online wire (2027-01-02)
Baseline `3728a7d0` passed all three workflows; Vercel READY and Render live. Abyss moves to `/abyss` and `abyss:*`; SPL uses `spl:action`. Every seated game uses canonical room `match/revision`, membership-scoped `code`, entry `id/token/room` and mutation `room` ACK. Abyss persists an additive match counter (old snapshots default to 0); SPL's internal matchId and game version remain storage/engine details, not wire aliases. Bot/remove requests use the common event and fields. Removed old namespace/event/payload handling and manifest exceptions; `operations` hooks preserve game-specific transaction, host transfer, visibility, validation, clocks and lifecycle. The SPL clock is projected locally on receipt. Existing session keys and tokens are retained; old memberId credentials are rewritten after successful resume. No table migration. Frontend and backend deploy from the same commit; previously opened tabs must refresh once both are live. No manual QA; new CI and deployment verification pending.


### V5.2.5 hotfix — SPL action validator (2027-01-02)
Framework Compliance for `4bbd5a0` failed two SPL regressions: action validation retained `matchId` after the new wire shipped. Repair the validator to require canonical `match` for action and challenge requests; preserve all rank/claim, code, revision, membership and timeout checks. Add rejection coverage for legacy-only matchId and verify canonical challenge validation. No gameplay change.


## V5.2.6 — shared keyed room scheduling (2027-01-02)
`room-timers.mjs` is the canonical owner for keyed timer replacement, identity guards, cancellation, pruning and shutdown. `createRoomBotJobs` composes it with existing worker tickets, so cancelRoom/close/prune clean both scheduling and pending decisions. Abyss, SPL, Rail, Mosaic and Gemstone use this owner; existing due-time calculation, animation delay, turn/AFK/grace, scoring, worker decision, retry and fallback policies are unchanged. Abyss's takeover timer remains a separate keyed timer domain sharing the same implementation, and its room sweep prunes deleted rooms. Last Moon retains its existing centralized phase/AI sweep; it is not forced into turn-based timer semantics. Tests cover stale callbacks, replacement and cleanup. No gameplay or DB migration. CI/release validation pending.

### Approved follow-up roadmap
V5.3 shared experience: extend current match controls, quick rules from existing rule content, action feedback, turn notifications and match recap. V5.4 first-time tutorials and optional convenient game shortcuts; keep game-specific board layout and breakpoints, check responsive defects when needed; no accessibility feature project or wholesale responsive redesign. V5.5 active local recovery and pass-and-play privacy (only where supported, no match archive). V5.6 asset/preloader and performance review. V5.7 game capability metadata via existing registry and new-game playbook/CI. Audit current ownership before each phase; do not add second state, UI or transport owners.


## V5.3.1 — shared rule entry, background turn attention and action feedback (2027-01-02)
Baseline `f3115da7` passed all three workflows; Vercel READY and Render live. Move existing Abyss/SPL/Rail quick-start components out of App into `GameQuickStart`, which also composes the existing Gemstone/Mosaic/Moon guides. One rule source and dialog per game; library still uses How to play, selected game toolbar uses Rules. SPL's fixed board uses its existing InTableSettings, not a second visible hub toolbar. `GuideTrigger` owns the compact/full trigger and distinct dialog IDs. No change to rule copy or board layout. Existing TurnNotice now also marks the browser tab title for an eligible online turn while hidden, using one pageTitle owner and the current notification preference; no OS notification permission, hidden role or player names. Extend sharedRoomErrorText/RoomNotice and the existing SPL status with helpful canonical action errors; wire codes and game rules unchanged. Added unit and isolated six-game browser smoke coverage. Match recap is the next subphase, not a second result system. No accessibility project or responsive board rewrite. New CI/release verification pending; no manual QA.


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

### V5.3.4 review outcome

All six result surfaces already compose MatchResults and applicable shared primitives. Keep game-owned result layouts and timing, including multi-stage Abyss, inline SPL, ranked score breakdowns and Moon team recap. No broad result refactor is required; see the result-system review in framework-feature-audit.md.


## V5.4.1 — Shared entry UX audit and first corrections (2027-01-02)
See [UX audit and follow-up plan](framework-v54-ux-audit.md). Baseline `a717e547`: all three GitHub Actions workflows passed and Vercel status was success. Improve public-directory completeness/loading messages, nickname prerequisite guidance and Hub room status without changing the polling logic, join intent, registry, shared lobby API or game rules. No new shared owner. No manual/browser QA started. This is a source-based first audit; remaining V5.4 phases and new CI/deploy evidence are tracked independently.


## V5.4.2 — First-use nickname feedback and bilingual quick guides (2027-01-02)
Baseline `ced63964` passed Framework Compliance, Astral Dominion Demo and The Last Moon Engine CI; Vercel commit status success. PlayerProfile keeps the existing local nickname key and save/clear semantics; reports actual save failure and retains draft, explains optional lobby entry and faster public-room joining. A single GuideLanguageSwitch uses the existing guide controls across all six games; the three legacy quick guides now offer EN/VI content, translated example labels, and the existing engine-backed examples. Gemstone/Mosaic/Moon keep their content, defaults and locale ownership. No new route, automatic join behavior, tutorial engine, gameplay rule, asset or server changes. See [UX audit](framework-v54-ux-audit.md) for scope and remaining phases. Static Impeccable clarify/polish and Vercel review; no manual/browser/E2E QA started. New CI/deployment evidence separate.


## V5.4.3 — Lobby, reconnect and replay affordances (2027-01-02)
Baseline `68d9a593`: all three existing workflows passed and Vercel commit status success. LobbyReadinessNotice consumes the existing lobbyPolicyFor snapshot across Abyss, SPL and SeatLobbyContent (Rail, Mosaic, Gemstone); it explains minimum seats, capacity, pending/disconnected state and guest readiness. The Last Moon keeps its existing deck-aware readiness hint. PublicRoomDirectory labels the existing saved seat's link Reconnect, preserving its href, session guard and one-shot join intent. Shared matchActionUnavailableReason supplies the existing host guard and localized reasons for ResultsActions (Gemstone, Moon) and RematchControl (SPL); View board and game-owned results stay intact. No automatic retries, new game state, server/engine, CI or rule changes. See [UX audit](framework-v54-ux-audit.md). Static review only; manual/browser/E2E QA not run. New commit CI and deploy evidence independent.


## V5.4.4 — Existing motion interruption and reduced-motion corrections (2027-01-02)
Baseline `8e81eb3`: Astral Dominion Demo and The Last Moon Engine passed; Vercel status success. Framework Compliance failed in phase3.test.ts (205/206 web tests passed): a literal HTML assertion omitted the newly explicit button type in ResultsActions. Update the assertion to reflect the native button type, keep the enabled View board/disabled replay guarantees, and verify the explanatory status; CI gate unchanged.
BoardMotion now invalidates cached anchors and cancels an active flight on layoutKey change, and watches visualViewport scroll in addition to existing resize/scroll/reduced-motion signals. The supplied Gemstone layoutKey covers locale/compact mode. Native controlled dialog ignores an obsolete close event after reopen and clears a cancelled backdrop gesture. SPL card/deal and Rail card-flight decorative clones are hidden under reduced motion rather than freezing over the canonical board; no change to timelines, phase locks or durations. Rail marks the visual clone decorative. Preserve game-specific animation and result pacing (including Gemstone's owner-approved durations and Moon night cycle). Source-based Emil guidance plus Vercel final review; no manual/browser/E2E QA or profiling; new CI/release independent. See [UX audit](framework-v54-ux-audit.md).


## V5.4.5 — Responsive refinement of shared surfaces (2027-01-02)
Baseline `2befb5bc`: Framework Compliance, Astral Dominion Demo and The Last Moon Engine passed; Vercel commit status success. ResumeRooms now opts into the existing directory card's two-column identity/reconnect variant instead of inheriting the public-room icon/occupancy tracks, on both narrow and wide layouts. Shared lobby permits identity/status/actions to reflow, and its private-only variant uses one content column. The single MatchSettings panel in the Hub header anchors below the actual shared header height on small/low viewports; SPL's fixed-board dock and existing game-specific geometry remain unchanged. Long localized names, status, titles, standings and guide content wrap; CommonDialog contains scrolling and preserves close/action layout. Existing library grid, tokens, breakpoints, navigation, room rules, state and CI remain. Static UI/UX Pro Max, Impeccable adapt/polish and Vercel guidance; no manual/browser/E2E QA. New CI/deployment independent. See [UX audit](framework-v54-ux-audit.md).


## V5.4.6 — Static UX closure and release handoff (2027-01-02)
Baseline `ab152680`: all three workflows succeeded, including Framework Compliance fast gate and isolated six-game browser smoke; Vercel commit status success. Final static review closes the remaining scoped status inconsistency: Rail/Mosaic pass their existing host-action snapshot to ResultsActions; Abyss's game-owned multi-stage scoreboard distinguishes waiting for host/connection/seat/pending/blocked while keeping View Final Results locally available; Moon guest results use the shared localized reason. Paused public room count explicitly says Last update. Extend existing source-based regression cases for host-action reason/copy and lobby readiness; CI configuration unchanged. No rules, room protocol, result calculation, phase timing, storage or server change. Update reusable component documentation and new-game checklist; old V2 release/roadmap are historical. See [V5.4 audit closure](framework-v54-ux-audit.md#v546-closure-and-handoff). V5.4 scoped code complete on commit; latest CI/deployment evidence separate; manual/device/full online QA deferred, acceptance not certified. V5.5 next: inspect current local recovery and pass-and-play privacy owners first; no match archive, hidden state leak or changed online contract.

## V5.5.1 — Local recovery and privacy inventory (2027-01-02)
Baseline `d73a6369`: all three workflows passed and Vercel commit status success. Source inventory in [V5.5 Local recovery audit](framework-v55-local-recovery-audit.md) identifies Abyss, SPL and Gemstone as the existing Local snapshot owners; Rail/Mosaic only retain existing result statistics, and Moon explicitly stays in trusted device memory. Preserve keys, game payload ownership, commit-before-animation and private handoff. Next V5.5.2 hardens the existing three recovery paths without broadening persistence, followed by private handoff, invalid-state UX and review. Documentation-only; no manual QA, runtime code, CI/CD or Online changes. No manual deploy.
