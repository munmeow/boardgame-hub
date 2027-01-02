# Framework V5.4.1 — Shared UX audit and targeted entry improvements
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
