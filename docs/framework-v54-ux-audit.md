# Framework V5.4 — Shared UX audit, targeted improvements and closure
Date: 2027-01-02 · Baseline: `a717e5470e501cd1a3a8862c55c5d07413c5ac81`

## Scope and evidence
Source-only review of the Hub, profile, saved-seat entry, public directory, existing guide entry points, shared room entry, waiting room, connection/confirmation feedback, invite dialog, shared match toolbar, inspection and result components. Inspected RoomEntry consumers in Abyss/SPL/Moon and SeatLobbyContent for Rail/Mosaic/Gemstone; read Gemstone and Moon GDDs (legacy games have registry and existing implementation rather than separate root GDDs in the inspected tree). Retain existing game board geometry, game-specific rules and supported modes. This is not a visual audit of all six gameplay screens, detector run, accessibility certification, benchmark or manual QA. No numerical health score without rendered evidence.

References: AGENTS.md, WORKFLOW.md, SKILL-REGISTRY.md, standards 01/02/06, framework-feature-audit.md, new-game-playbook.md; Impeccable COMPATIBILITY.md, SKILL.md, reference/audit.md and reference/polish.md; Vercel web-design-guidelines COMPATIBILITY.md, SKILL.md and references/command.md. Static Markdown guidance only; missing Impeccable runtime/craft-floor handled by project standards. No standalone motion or new-layout skill needed for the narrow fixes.

## Ownership map (preserve)
| Surface | Existing owners | Decision |
|---|---|---|
| Hub | App, registry, PlayerProfile, PublicRoomDirectory, ResumeRooms | Keep canonical metadata and saved-seat flow. No new directory or profile store. |
| Public directory | usePublicRoomDirectory, publicRoomDirectoryModel, publicRoomJoinIntent | Preserve polling/idle/partial-source handling, link routes, session guard and one-shot join. Improve rendering only. |
| Room entry & waiting | RoomEntry, WaitingRoom, OnlineLobbyFrame, SeatLobbyContent, LobbyActions | Shared presentation across six games; preserve ready/start, server validation, per-game configuration and max seats. |
| Rules & onboarding | GameQuickStart, LibraryGameGuides, game-specific guides | One rule source/entry flow. Improve relevant existing guides; no parallel tutorial rule engine. |
| In-match | MatchToolbar, MatchSettings, MatchInfo, TurnNotice, BoardMotion | Keep one portal and existing per-game projections; no hidden information disclosure. |
| Results | MatchResults and game-owned result content | Preserve V5.3.4 review decision; no broad replacement. |

## Confirmed source findings
| Priority | Evidence | Resolution / next action |
|---|---|---|
| P2 | PublicRoomDirectory.tsx: aggregate count marked live with any available source and empty All games message asserted no open rooms even if other configured sources were missing. Partial initial fetch also displayed unavailable text before completion. | Fixed: distinguish complete/partial counts, responding-game empty state, checking and unavailable. Refresh shows pending state, unavailable without configured servers; clear stale join notice when filter or explicit refresh changes. |
| P2 | RoomEntry.tsx: canJoin requires a nonblank nickname, but empty nickname disabled both create/join without explaining why. Disconnected list header could show zero as if current. | Fixed: contextual EN/VI inline nickname guidance with accessible association; preserve validation and public-room intent, hide the stale count while disconnected; retain existing connecting message. Explicit input names/autocomplete. |
| P2 | App.tsx: paused card counts retained the open-room styling and Production footer still said Development preview. | Fixed: paused state is not styled live; correct the footer and checking copy. |
| P2 | PlayerProfile.tsx: save button has no explicit acknowledgement or storage failure feedback; saved name is prerequisite for automatic directory join. | Follow-up V5.4.2: refine existing profile form and explain first-time path; preserve nickname storage and manual join. |
| P2 | GameQuickStart.tsx: legacy Abyss/SPL/Rail guide markup is English-only; LibraryGameGuides and newer game guides already implement language choice. | V5.4.2: reconcile actual rule content with legacy engine/docs; use the existing guide owner, avoid altering rules or adding a second tutorial. |
| P2 | MatchResults.tsx: some replay controls have disabled state without explanation at the shared ResultsActions layer; RematchControl already handles host waiting text. | V5.4.3: inspect per-game caller states and reuse existing match action policy/copy where applicable; do not assume disabled means only host restriction. |
| Unverified | Responsive fit at narrow widths/high seats/long names and motion interruptibility require rendered checks; code has responsive layouts and shared motion preferences. | V5.4.4/5.4.5: inspect specific defects before editing; no global board redesign or performance claim. |

## Final static review
Vercel reference applied to final diff (RoomEntry, PublicRoomDirectory, App): existing labels and exact create/join button names preserved, nickname hint associated with input, existing status regions reused, refresh/filter controls have truthful states, links retain navigation behavior, no new animation or layout measurement. Existing Hub language is English; added shared RoomEntry copy is EN/VI. Existing unrelated gaps above remain open. No changes to server, game engines, CI, match timers or game rules.

## Follow-up
1. V5.4.2 first-use UX: existing nickname form, rule entry and bilingual content gaps.
2. V5.4.3 interaction polish: Hub, lobby and result affordances, canonical shared state only.
3. V5.4.4 motion review: Emil skills only where motion changes are relevant.
4. V5.4.5 responsive defects: preserve game-specific layouts; validate at requested QA stage.
5. V5.4.6 final static review and close remaining scoped findings; distinguish CI from manual QA and acceptance.

Baseline CI: all three workflows success, Vercel success. New commit CI/deployment must be observed separately. Manual/browser/E2E QA NOT_RUN for this change set.


## V5.4.2 implementation disposition
- Fixed the two first-use findings: existing PlayerProfile now distinguishes save/clear/failure and preserves entered text on storage failure; no account or new storage. Lobby nickname and public room join intent remain unchanged. Hub remains English as before; existing bilingual game/lobby behavior is unaffected.
- Existing GameQuickStart Abyss, SPL and Rail guides now switch EN/VI including textual examples; translated the existing user-project guide copy, checked representative constants/turn/score against the legacy engine sources. Preserved English labels used by existing CI, imagery, dialog IDs, link routes, and all rule behavior. No separate GDD files for those legacy games were found previously; current engine and existing guide are source of truth. SPL flavor names/card art stay in their game terminology.
- Shared GuideLanguageSwitch replaces repeated controls in LibraryGameGuides and MoonOnlineGuide; no new locale store, defaults stay unchanged. Existing guide CSS reused with narrow header wrapping and profile styles. No new game rules or frontend dependencies.
- Skill references read: Impeccable COMPATIBILITY.md, SKILL.md, reference/clarify.md and reference/polish.md; web-design-guidelines COMPATIBILITY.md, SKILL.md and references/command.md. Source-based language/state, label, focus, responsive wrapping and dialog ownership review, not measured UX or browser QA. Impeccable runtime/craft-floor not used per adapter, no UI skills CLI. Motion and new-layout skills N/A.
- Baseline `ced63964`: 3/3 CI success, Vercel success. New CI/deployment independent; manual/browser/E2E QA NOT_RUN. Next: V5.4.3 interaction and replay affordance review.


## V5.4.3 implementation disposition
- Public directory: distinguish Reconnect when the saved seat matches the listed room; preserve the existing saved-session conflict notice, click handling, route and one-shot join intent. No new state owner.
- Waiting room: LobbyReadinessNotice receives canonical enough/withinCapacity/ready flags; five games share this presentation. Host remains exempt from Ready; bots and server authorization are unchanged. Moon retains its deck-specific readiness copy and setup checks. Existing status rows and start guard stay in place; no second control.
- Results: matchActionUnavailableReason is the same predicate as the existing host guard expressed as a reason. ResultsActions and RematchControl report reconnect, waiting for host/seat, pending, paused or blocked where applicable, using shared EN/VI copy. Gemstone and Moon keep View board and explicit caller host guard; SPL keeps its existing rematch handler. Unchanged bespoke result controls in other games are not represented as fully audited or visually verified.
- Static Impeccable clarify/polish plus Vercel final review of changed paths: control labels, native button types, truthful disabled reasons/status regions, text wrapping, existing navigation and policy ownership. References: Impeccable COMPATIBILITY.md, SKILL.md, reference/clarify.md and reference/polish.md; Vercel COMPATIBILITY.md, SKILL.md and references/command.md. No motion/new-layout skill, upstream runtime or CLI.
- Baseline `68d9a593`: Framework Compliance, Astral Dominion Demo and The Last Moon Engine succeeded; Vercel status success. New CI and deployment independent. Manual/browser/E2E QA NOT_RUN. Next V5.4.4 motion review.


## V5.4.4 implementation disposition
Motion inventory: React/CSS keyframes and transitions; shared BoardMotion for confirmed Gemstone events, MatchExperience/MatchPresentation for turn/action/delta notices, native useControlledDialog for modal state, connection spinner, and game-owned Rail/SPL flights, Mosaic scoring, Abyss dice/diver and Moon night scenery. Frequent gameplay controls should respond immediately; occasional confirmed events/notifications explain state, rare results retain game pacing. Existing motion-speed preference and reduced-motion rules remain canonical. No animation dependency or parallel token system.

| Finding | Disposition |
|---|---|
| P2: BoardMotion accepted layoutKey, but a same-sequence layout change left a flight using obsolete viewport coordinates; visualViewport scroll not subscribed. | Cancel and rebaseline when layoutKey changes, subscribe/unsubscribe visual viewport scroll. If layout and confirmed event coincide, skip that decorative flight rather than calculate from stale anchors. |
| P2: asynchronous native dialog close event can arrive after a rapid reopen; cancelled backdrop pointer state can remain armed. | Check current native open state before dismissing and reset on pointer cancellation. No exit hold or focus delay. |
| P2: SPL and Rail reduced-motion CSS removed flight animation but retained a decorative clone at fixed coordinates (SPL flipper could also continue). | Hide the visual clone while reduced motion is active; canonical board, feedback text, timers and server timelines remain unchanged. |
| Deferred: game-specific cinematic sequences and long-running visual scenery, trigger/hover fit, motion feel and frame rate. | No timing rewrite or broad redesign. Source-only findings, real-device/reduced-motion and interruption QA remain pending. |

Static skill references: .agents/skills/improve-animations/COMPATIBILITY.md, SKILL.md, RULES.md, AUDIT.md, INTERRUPT.md and REVIEW.md; .agents/skills/web-design-guidelines/COMPATIBILITY.md, SKILL.md and references/command.md. Applied authorized focused fixes under the project adapter, not a runtime execution or a browser audit. Final review of changed paths: keep transform/opacity flight trajectories and existing duration/easing; cancel stale presentation independently of state, clean listeners, retain native dialog keyboard/close behavior and noninteractive decorative overlays. No changes to engines, server, CI configuration, routes or game pacing.

Baseline `8e81eb3`: Vercel success, 2/3 workflows success; Framework Compliance failed on stale HTML assertions in phase3.test.ts (205 passed, 1 failed; browser smoke skipped). Updated the assertion to require type="button" on View board and disabled Play again and added disabled-reason status assertion; no weakening or bypass of gate. New CI/deployment independent. Manual/browser/E2E QA NOT_RUN; next V5.4.5 responsive refinement.


## V5.4.5 implementation disposition
Target shared Hub/lobby/guide/settings/inspection/result/dialog surfaces only. Keep compact library grid (5/4/3/2/1 existing columns), responsive lobby and its content container queries, game-specific board geometry, single toolbar portal and UI state ownership. Design priority: correct column assignments, reflow rather than shrink labels, maintain reachable actions, no global overflow hiding or layout JS.

| Source finding | Correction |
|---|---|
| P2: ResumeRooms renders two children but inherits the four-column public directory track (40px icon allocated to name) and mobile public-room row assignments. | Explicit saved-seat card variant using two columns; preserve href, content and existing shared directory styles. |
| P2: WaitingRoom identity flex basis was zero; long localized status plus actions on narrow rows could compress names to very small widths. Header actions could also squeeze title. | Give identity a reasonable flex basis and wrap rows/status, limit interactive widths; existing room information remains visible. Private-only layout avoids empty second column. |
| P2: mobile MatchSettings panel was fixed at top 55px, while Hub header grows to 88/94px, and low-landscape fallback was top 8px. | Scope fixed panel to below existing --bgh-header-height and bound height to available viewport. Fixed SPL table dock retains its original geometry and portal. |
| P2: long guide copy, labels, room metadata, inspection and standings may dictate minimum sizes; CommonDialog scroll can chain and close icon can compete with long title. | Use shrinkable children and natural long-token wrapping, preserve modal close width and contained scrolling, allow 44px guide language control on coarse pointer. |
| Deferred: actual board fit, high-seat/in-game panels, 320/390/768/1440 and landscape, zoom and device keyboard. | No wholesale redesign; real rendering and interaction QA requested later. |

UI/UX Pro Max local `COMPATIBILITY.md`, `SKILL.md`, `references/quick-reference.md` (especially responsive/touch/typography) and relevant web-transferable `references/pro-rules.md`; Impeccable `COMPATIBILITY.md`, `SKILL.md`, `reference/adapt.md`, `reference/polish.md`; Vercel `COMPATIBILITY.md`, `SKILL.md`, `references/command.md`. Static references only, project adapter/standards used in place of runtime; Emil N/A. Final static review: native anchors and focus handlers remain, no new state or hidden controls, no forced horizontal clipping; existing disabled/loading/error copy, room entry and dialog ownership untouched. Changes are source-based fixes, not measured no-overflow/device evidence.

Baseline `2befb5bc`: 3/3 workflows and Vercel commit status success; V5.4.3 regression resolved by V5.4.4 CI. Current release CI/deploy independent; manual/browser/E2E QA NOT_RUN. Next V5.4.6 final scoped UX review.


## V5.4.6 closure and handoff
Final static source review (not detector output or measured rating). Inspect shared Hub/profile/directory/entry states, guide entry/locale, lobby policy and guest/host actions, all six game result consumers, existing motion cancellation and responsive contracts. Preserve the approved user workflow and game-specific presentation. Impeccable local COMPATIBILITY.md, SKILL.md, reference/audit.md and reference/polish.md; Vercel local COMPATIBILITY.md, SKILL.md and references/command.md. UI/UX Pro Max and Emil N/A for status/copy-only final corrections; no CLI/runtime, independent agents or manual browser QA.

| Scope | Status | Evidence/disposition |
|---|---|---|
| V5.4.1 truthful Hub/room entry states | Code complete | Public directory distinguishes partial/unavailable; paused aggregate caption now explicitly refers to last update. |
| V5.4.2 onboarding and EN/VI guides | Code complete | Existing nickname owner and guide language controls; six game guides, no parallel tutorial state. |
| V5.4.3 interaction and navigation | Code complete | Existing readiness and room-session guards retained. Rail/Mosaic now supply same replay state to shared ResultsActions. Abyss scoreboard no longer conflates every disabled host action with host waiting; final-results reveal remains local and independent. Moon guest uses shared reason copy. SPL/Gemstone existing shared paths retained. |
| V5.4.4 existing motion | Code complete | Layout/viewport cancellation and reduced-motion fixes; preserve custom game timing, no frame-rate claim. |
| V5.4.5 shared responsive surfaces | Code complete | Saved-seat layout, shared panel offsets, reflow and text wrapping; no whole-board redesign. |
| V5.4.6 final review | Code complete in this change set; CI/deploy independent | Regression assertions added for disabled reason and canonical LobbyReadinessNotice; no manual test execution or weakened gate. |

Observed historical evidence: V5.4.1 `ced63964`, V5.4.2 `68d9a593`: 3/3 workflows + Vercel success. V5.4.3 `8e81eb3`: Vercel success, 2/3 CI, Framework Compliance failed on obsolete exact HTML assertion; V5.4.4 `2befb5bc` corrected it and 3/3 CI + Vercel success. V5.4.5 `ab152680`: 3/3 CI + Vercel success; Framework Compliance run 53313547955 passed build, compliance, fast gate and isolated six-game browser smoke. These results pertain to those SHAs only. Final commit requires its own CI/deploy observation; Render unchanged, not reverified. QA manual/browser/E2E NOT_RUN by request (existing automatic CI browser smoke separately observed).

Final Vercel static disposition: preserve action labels/disabled guards, native button/link semantics, status explanations and existing language ownership; no new state or routes. Game ranking, next-dive/phase and rematch handlers stay authoritative; no added autoplay/retry. No in-scope source blocker identified after corrections; remaining rendered/mobile/zoom/long-name and all-phase match/reconnect/motion verification deferred, not claimed passed. QA next when authorized: real device widths 320/390/768/1440 and landscape, long labels/high seats, nickname/empty/partial/paused room list, saved-seat conflict/reconnect, EN/VI guide and single toolbar, host exemption/readiness, results/view board/rematch, motion interruptibility/reduced motion, private projections. Use isolated room DB, never production fixtures. No new accessibility or layout redesign initiative.

V5.4 scope closure is code/static review only, not release acceptance. V5.5 follows the approved roadmap: active local recovery and pass-and-play privacy only where supported; inventory existing state/persistence and private handoff ownership before choosing changes. No match archives or blanket recovery for unsupported modes.
