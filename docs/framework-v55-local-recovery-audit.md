# Framework V5.5 — Local recovery and private handoff audit

## V5.5.1 — Baseline and scope (2027-01-02)

Source baseline `d73a6369c3c6565e5ef98f905f829fc8cab058e5` (main): Framework Compliance, Astral Dominion Demo and The Last Moon Engine all completed successfully; Vercel commit status success. Static inventory, not runtime QA. Read the project agent workflow, registry, standards, new-game playbook, Gemstone and Moon GDD, existing registry and actual Local controllers. No UI/motion changes, so UI skills are not applicable in this stage.

### Current ownership

| Game | Active Local recovery | Storage owner / current key | Preserve |
| --- | --- | --- | --- |
| Abyss Relay | Yes, restores on mount | `DeepSeaAdventure.tsx`: `bgh-abyss-relay-local-v1`, state + bot levels + previous treasure counts | Persist committed direction and dice result before animation; no reroll on reload. Other updates use effect; restart removes snapshot. Public observation log and animation state are transient. |
| Salt, Pepper, Lime | Yes, restores on mount (human vs bots) | `SaltPepperLime.tsx`: `bgh-salt-pepper-lime-v1`, schema 1 engine state, bot levels, stats, reveal acknowledgement, pre-challenge state | Persist committed move before flights/reveal; preserve pending challenge presentation without replaying the engine mutation; reset removes snapshot. Deck, hands, claims and reveal data are not public. |
| Gemstone Dynasty | Yes, restores on mount | `astral-dominion/localMatch.ts`: `bgh.gemstone.local-match.v1`, version 1 envelope; `AstralDominion.tsx` owns Local state | Validated catalog, stock conservation, player IDs, phase and turn; preserve return/guardian phase, RNG result, sealed cards, bot difficulty and setup. Existing latest snapshot can include finished state (GDD); no archive. Online currently initializes the Local reader but gates writes and uses the online projection. |
| Rail and Ticket | No | `VietnamRail.tsx`: game/setup state in memory; `RailPolish.ts` / `experience/history.ts`: existing result statistics only | Keep opening ticket selection, per-seat private tickets/hand, existing statistics; no new resume or archive. |
| Mosaic | No | `Mosaic.tsx`: game, seats and scoring run in memory; `history.ts` / `experience/history.ts`: existing result statistics only | Keep deterministic scoring/animation and existing statistics, no new resume. |
| The Last Moon | No, intentional | `the-last-moon/Local.tsx`: in-memory roster, round, cursor, seat view and opened flag | GDD requires trusted device memory only; no Local/session storage for roles, hidden actions, votes or private views. Language preference is not match data. |

Registry local routes cover all six; a Local route is not a recovery capability. `ResumeRooms` and online session credentials are exclusively Online. `experience/history.ts` is an existing completed-result statistics owner for Rail/Mosaic, not an active snapshot owner. Do not reuse either as a Local recovery mechanism.

### Static findings and disposition

- P1 — Abyss restore currently checks only player/track arrays and botLevels existence. SPL checks schema, players/deck arrays and bots mode, with optional legacy log removal. Neither is equivalent to a validated engine state; structurally invalid saved data can reach a renderer or bot. In V5.5.2 inspect game engine types/invariants and strengthen the existing decoders, without invalidating legitimate legacy snapshots or inventing missing hidden state.
- P1 — Preserve the committed-before-presentation boundary in Abyss dispatch and SPL queueMotion/challenge. Gemstone currently writes via Local state effect and validates on decode. A shared storage helper may handle safe read/parse/write/remove and storage access failure, but game owners must validate semantic payload and preserve existing key/envelope/commit ordering. Do not use a second in-memory match owner or duplicate save effect; never write partial UI selections as confirmed game actions.
- P2 — Distinguish unavailable storage, missing save, unreadable/incompatible save and valid restore in the existing Local entry path. Currently failures generally fall back silently to setup; Gemstone/Abyss null-state effects may clear a rejected record. V5.5.4 should choose an explicit localized fallback without exposing snapshot data, writing on mere inspection, introducing a second lobby or offering unsupported resume. Check current restart/rematch semantics before changing finished retention; latest finished snapshot is not an archive, and must not be silently removed by this audit.
- P2 — Moon already hides on blur/pagehide/hidden document/Escape and before device transfer or exit confirmation. Each human gets the private window even if role cannot act. Reopening the same seat retains the prior view/action acknowledgement; passage clears private view and remounts MoonMatch for the next seat. V5.5.3 review stale view, focus, lifecycle, group discussion and transfer boundaries against actual source without extending storage. Browser-level same-device privacy is UI protection, not security against developer tools or a person watching. No role-dependent public prompt or narrator leak.
- P2 — Gemstone Local reader is invoked in the Online mount although its writes are gated. Inspect route mounting and isolate Local read from Online as part of V5.5.2; no changes to online session or server state. Stored Local data may include hidden decks (trusted device only); no sharing to generic public log, telemetry or directory.

### Implementation sequence and acceptance

| Stage | Scope | Static/code acceptance |
| --- | --- | --- |
| V5.5.1 | Inventory (this document) | Existing owner, compatibility key, sensitive payload, exclusion and findings recorded for every game. |
| V5.5.2 | Supported Local snapshot infrastructure | Only Abyss/SPL/Gemstone. Preserve legacy keys and formats; shared safe I/O only where identical, validators game-owned; no RNG replay or additional save slots. Add targeted automated regressions in existing suites for malformed/legacy, blocked storage, active transition/phase and clear. |
| V5.5.3 | Existing privacy handoff | Review and patch only Moon's existing in-memory handoff and other supported game's private view if concrete defect; neutral handoff, same-seat acknowledgement, private DOM unmounted on transfer/hide, no persisted secrets or timing/engine changes. |
| V5.5.4 | Resume and invalid-state experience | Use existing entry/setup and shared notices/dialogs where relevant; explicit states and localized safe copy, no duplicate resume control/route or online ResumeRooms changes. Keep completed state policy documented and do not add completed history. |
| V5.5.5 | Closure | Re-audit all six, document final supported capabilities and migration constraints in shared contract/playbook, review CI and deployment per commit. Device/manual reload, storage-blocked and private handoff QA only when authorized. |

Non-goals: extending persistence to Rail/Mosaic/Moon, new archive/history/replay, database or Online changes, saving transient motion or hidden Moon payload, changing game rules, new storage/telemetry service, additional CI gates or manual browser tests. No runtime code was changed in V5.5.1. Follow the existing CI/CD, do not manually deploy/restart for this documentation-only commit.
