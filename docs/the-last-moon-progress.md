# Development Progress — The Last Moon

Last updated: 2026-12-31 | Owner: munmeow | Game ID: the-last-moon
Branch: main | Phase 8.1 · Night cycle | Phạm vi tính năng v1 đã triển khai · Nghiệm thu một phần

Playbook: [v2.0](new-game-playbook.md) · [GDD](the-last-moon.md) · [Guide](the-last-moon-how-to-play.md) · [Test & Release](the-last-moon-test-release.md)

## Phase 8.1 — Đồng hồ đêm và bình minh

Đồng hồ kim bên phải chạy từ 22:00 đến 06:00. Online hiển thị giây hành động ở giữa và dùng thời lượng do server cấp. Local tiến theo lượt chuyền máy, giữ thời gian thao tác tự do. Cảnh bình minh xuất hiện cùng pha thảo luận. Không thay đổi luật, socket hoặc thời gian từng vai. Bằng chứng 8.0 bên dưới chỉ áp dụng cho bản trước. Chưa nghiệm thu hình ảnh trên thiết bị thật.

## Phase 8.0 — Bàn giao ngày 31/12/2026

| Phạm vi | Trạng thái | Bằng chứng |
|---|---|---|
| Local, bot và chuyền máy | Đã triển khai | Kiểm tra một phần màn hình 10 ghế trên desktop |
| Online | Đã triển khai | Socket.IO từ 3 đến 10 ghế trên server CI cô lập |
| UI song ngữ và hướng dẫn | Đã triển khai | [Hướng dẫn](the-last-moon-how-to-play.md), còn kiểm tra thiết bị |
| Production | Vercel READY · Render live | Web `84a1449`, server `570c5d3` |
| Kiểm thử tự động | 32/32 đạt | [The Last Moon Engine](https://github.com/munmeow/boardgame-hub/actions/runs/53000978368) tại `f92c3c7` |
| Nghiệm thu tổng thể | PARTIAL | [Các mục còn mở và phương án phục hồi](the-last-moon-test-release.md) |

Đợt này bổ sung bảy ca Socket.IO vào bộ kiểm thử hiện có và cập nhật tài liệu. Không thay đổi bản chạy, luật, giao thức hoặc chính sách lưu trữ. Ưu tiên bảo trì là xử lý lỗi có thể tái hiện và hoàn thành những mục nghiệm thu còn mở. Không tự thêm chế độ hoặc đổi luật khi xử lý phản hồi.

## Nhật ký trước Phase 8.0

Các trạng thái dưới đây mô tả từng thời điểm triển khai. Bảng trên và hồ sơ nghiệm thu ghi nhận bản hiện hành.

### Increment
- Shared framework result presentation, private action notification, EN/VI language selection without reconnecting, reconnect status and retry, seated-player connection/takeover indicators, narrator respects shared sound/volume, mobile layout.
- Library online onboarding guide; does not replace full design/rule documentation.
- Waiting room: edit applied deck or clear draft, remove expired disconnected seats, reset configured deck and readiness when membership changes.
- No gameplay engine changes, no other game implementations changed, no main merge, no service deployment triggered manually.
- The Last Moon uses its existing in-memory room store; server restarts cannot restore rooms. Do not claim durable reconnect through restart. Browser reconnection to the same running process is a separate capability.
- Next: establish compatible isolated Preview frontend/backend baselines; review original game design, privacy, edge cases, and release gates. No production release until separately approved.

### Evidence
Code paths in this increment: `apps/web/src/app/games/the-last-moon/`, the scoped library entry in `App.tsx`, `apps/server/src/the-last-moon-rooms.mjs`. Release and QA evidence pending.

### Local Pass & Play increment — 2026-12-31
Owner expanded scope to Local + Online with local bots. Local route uses the existing engine and private player projections, with 3–10 configurable seats (at least one human), basic bot policy, default deck, shared results, rematch and exit. Night and private confirmations advance by explicit handoffs instead of the online deadline. Each human receives a neutral handoff, even if no action is available. Local group discussion has no time limit and no integrated bot chat. Private UI is unmounted during handoffs and when the tab loses focus; no game state is stored on disk. Shared-device trust is required: client memory/DevTools and shoulder-surfing cannot be secured like independent online sessions. No engine rules or Online server changes. New increment QA: NOT_RUN; deployment UNVERIFIED until pipeline evidence. Local custom-deck editing and more advanced bot policies are not included in this increment.

### Local setup and guide follow-up — 2026-12-31
Vercel deployment for fix `ebe0cd5` was READY; this is build evidence only, not gameplay QA. Added seat presets for solo/multiplayer/mixed play, custom deck editor using existing engine inventory/validation, rematch preserves the selected deck, explicit handoff progress and confirmation, and Local/Online onboarding tabs. Changing seat count resets the deck to a valid default. No new gameplay rules, bot policy changes or online server changes. New deployment and manual QA remain unverified.

### Production release — 2026-12-31
Owner requested direct Production releases starting with this increment. Merge the existing game branch into current main without undoing other games' shared framework updates. Preview frontend SHA `7c06ca50e5e109016e18d1afc6737fcd69624258` was READY. Include the existing engine in the Render build chain and retain automated gates. Production frontend/backend deployment evidence is pending; no manual gameplay QA requested or run. No further preview branch required for subsequent owner-requested Production updates. Room state is still in-memory for The Last Moon; a server restart can interrupt active matches.

### Phase 7.1–7.2 — Responsive board and Pass & Play
2026-12-31: Compact board with a separate private/interaction column, scaled cards on small screens, accessible target names, explicit selection count and clear action, horizontally scrollable private observations, and focus restoration on the handoff screen. Private UI hides on page background, blur or Escape. No rules, bot policy or server changes. Production frontend release requested; backend remains on the compatible live version. No manual tests performed. Layout and privacy behavior need player acceptance.

### Phase 7.3 — Local Bot discussion — 2026-12-31
Implemented a rule-based public discussion panel before private confirmations, with opening remarks, questions directed to one or all bots, candidate opinions and confidence replies. Each discussion profile receives only its own engine projection; no raw private data, other seat views or final results are used in its answer generation. Dialogue and generated profiles are ephemeral; questions use predefined choices, not a free-text language model. No changes to the existing voting policy, room server or rules. Online takeover bots do not impersonate disconnected humans in chat. Production frontend release requested; manual gameplay QA not run.

### Phase 7.4 — Presentation and narration — 2026-12-31
Added shared browser speech controls (opt-in, replay, language-matched installed voice, global audio/volume, cancellation when hidden), public phase sound cues, and phase/selection animations using shared motion speed and reduced-motion preference. Local speech announces public phases only (never seat, role, private selection or handoff); no private-action sounds or animations delaying state. Online slot durations unchanged. Speech availability depends on browser/device voices. No audio asset or gameplay rules changed. Production frontend release; no manual tests run.

### Phase 7.5 — Final results and visual recap — 2026-12-31
Reused MatchResults and ResultsActions for a compact, bilingual winner announcement, preserving View board and host-controlled rematch. Added a final-only recap showing initial and final roles, recorded swaps, eliminated status, individual votes and received vote counts, plus center card transitions. Winner flags and elimination always come from the authoritative final projection; vote counting is presentation only. No new rule inference, rank or win-reason calculation, no match archival. Local and online use the same components; private panel is hidden after the public result. No backend or other-game changes. Production frontend release; manual QA not run.

### Phase 7.6 — Private role guidance and selection review — 2026-12-31
Local and Online share bilingual hints for all eleven starting roles. Active night prompts use only the viewer’s projected peers and peek permission. The lone wolf can explicitly decline the peek. Selection review lists player names or center positions and required counts before submitting a night action or vote. Only the original role is labelled as such. No engine, timing, bot, transport or backend changes. Manual gameplay QA not run.

### Phase 7.7 — Online lobby and reconnect — 2026-12-31
Show connected ready seats, minimum players, host guidance, missing members and takeover status in VI/EN. The 120-second grace period is a policy label because snapshots do not include disconnect timestamps. During a local network interruption the online board unmounts until the shared connection confirms a resumed snapshot. Unsubmitted targets and chat drafts clear. Retry reconnects only. Replaced sessions direct players to the active tab. The existing server remains responsible for pausing, role timing, host transfer and takeover. No backend, shared transport, rules or Local changes. Manual multiplayer QA not run.

### Phase 7.8 — Bilingual How to Play — 2026-12-31
The Hub guide now opens on a quick start, with illustrated role order, voting and victory examples, Local handoffs and Online timing/recovery. The guide and private prompts share role instructions. Reconciled the written guide with implemented takeover and final-role rules. No gameplay, server or protocol changes. Manual browser and multiplayer QA not run.

### Phase 7.9 — Responsive gameplay and controls — 2026-12-31
Compact face-down seats on phones and tablets, expanded mobile selection hit areas with check marks, and role guidance above the targets. On small screens reveal and discussion prioritize private information and chat. Vote hides the inactive center cards. Wide layouts balance player rows, preserve visible card labels and highlight enabled primary actions. Updated deck steppers, chat input, handoff controls and narrow recap layout. No engine, online protocol or other game changes. Full multiplayer and multi-viewport acceptance pending.

### Phase 8 — Online night atmosphere and timing — 2027-01-01
The Online server publishes elapsed and total public simulated-night time across opening, wake, 15-second action and sleep cues. The analog clock interpolates through all public cues from 22:00 and only reaches 06:00 on the authoritative transition to discussion; the action timer remains independent. Pauses and reconnect snapshots re-anchor both clocks. A five-second visual and optional sound warning is public and never identifies hidden actions. Vietnamese recorded narration seeks to the live cue position after metadata loads and cancels stale playback. Two bundled, original ambience clips (night and dawn) are looped quietly beneath speech, within the shared sound/volume preference, with an independent per-device ambient toggle; background tabs and paused matches stop audio. Local/AI workflows, game rules, individual role durations and other games are unchanged. Manual gameplay and audio listening acceptance remain pending.

### Phase 8.1–8.5 / 9.0 — Online release hardening — 2027-01-01
Implemented same-revision clock refresh for active public cues (Last Moon only), foreground refresh, transient target reset on slot and connection changes, match-scoped idempotent room chat with confirmed delivery and retained drafts, chat scroll anchoring, clear discussion readiness and private sealed-vote states, responsive audio controls and explicit media gesture priming, and online result-dialog focus/error handling. Automated socket coverage includes same-revision elapsed-time snapshots and sender-only idempotency keys, in addition to the existing 3–10 seat lifecycle suite. No engine or Local/Bot workflow changes; no match history, spectators, or discussion time limit. Online feature scope is closed for the current design; QA/release gates remain independently tracked in the test-release document. Production verified at c05f856: The Last Moon Engine and Astral Dominion Demo CI success; Vercel READY and Render live. Full manual device acceptance remains deferred; see the linked test-release document.

### Phase 9.1 — Online acceptance and concurrency fix — 2027-01-01
Production browser acceptance found simultaneous recognition and discussion confirmations could be rejected due to another seat's public revision. Accept only valid, same-match, same-phase independent confirmations from the current seat; all private night and vote actions retain strict revision checks. Bot takeover uses the same private revision policy as human actions. Added targeted room and Socket.IO regression tests and a reproducible exhaustive deck-composition acceptance script. See the detailed test-release record. No rules, Local UI, bot decision policy or other games changed.

### Phase 9.2 — Restricted Online deck setup — 2027-01-01
Owner supplied one fixed three-player deck and three permitted four-player pools (Classic default, More Bluffing, Solo-Wolf). Reused current +/- controls and existing Apply validation, no new UI layout. Four-player draft buttons permit only transitions toward one of the approved pools; the server rejects all other configurations. Five to ten players keep the existing customization rules. Local and core engine untouched. Acceptance simulation now samples only eligible server configurations while retaining the exhaustive shared-engine matrix.


### Experimental AI 2.4 — Vietnamese dictionary and clarification — 2027-01-01
Owner approved a lightweight, rule-based language layer instead of external models. Shared normalization + game dictionary, exact-name resolution, concise Vietnamese claims and directed questions, and bounded bilingual clarification integrated with existing experimental online bot dialogue. Unknown/ambiguous messages do not become evidence. Feature remains gated; no engine, Local, other game or Production changes. See the AI experiment README for scope and limitations. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED.


### Experimental AI 2.5 — bounded conversation context — 2027-01-01
Added typed clarification/reply slots for starting role, Seer observations and two center cards, Robber and Troublemaker targets. Context starts only after a public bot prompt, is single-use and invalidated by any subsequent human message or the default 12-second expiry. Human readiness is never gated by context. Full explicit statements override contextual interpretation; unknown or ambiguous replies do not enter the belief model. Existing pacing, deduplication, gated Online integration and engine rules unchanged. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. No Local or Production changes.


### Experimental AI 2.6–2.7 — social reasoning and probes — 2027-01-01
Separated sampled claim fit from final faction and joint partnership estimates. Downweighted role claims conflicting with legitimate private initial observations without treating lying as proof of an opposing faction. Added private descriptive pressure indicators and neutral timing clarification for public accusations; probe suspicion never enters the role posterior or reveals hidden roles. Partner support and bounded vote coordination now consider conditional final alliance, allowing ordinary public challenge if an initial partner may have changed sides. Existing engine, discussion limits, Online gate and Local unchanged. Added unrun regression fixtures. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. Thresholds and inference quality require gameplay validation.


### Experimental AI 2.8–2.9 — coordinated public covers and alliance reassessment — 2027-01-01
Adaptive bots cache posterior per unique voluntary evidence revision, excluding own public cover and repeated/reordered statements, and track initial partners with aligned/watch/possible-change hysteresis. Support and complementary cover preference depend on current conditional partnership; potentially relevant public swap claims trigger neutral clarifications. Contradicted covers are not endorsed, duplicate group support is suppressed, and an exposed bot without a defensible cover can ask about timing before claiming a role. No private alliance disclosure, fabricated night evidence, or forced vote; final ballots use fresh existing outcome calculation. Added unrun regression fixtures. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. Online gate, engine, Local, other games and Production unchanged.


### Experimental AI 3.0 — integrated human interaction — 2027-01-01
Completed the first integrated code increment: explicit Vietnamese/English role grammar for all eleven role declarations and the supported night actions/observations, stage-aware Robber/Insomniac facts, typed center/recognition/final-role replies, and bounded priority for direct human questions. Combined with previous private faction inference, alliance strategy, evidence cache, convergence and legal online action handling. Existing Online feature gate remains off by default; no Local, engine or other-game changes. Code IMPLEMENTED; QA NOT_RUN; deployment NOT_DEPLOYED. Added regression fixtures without execution; human playtest and resource acceptance pending.


### AI 3.0 acceptance — 2027-01-01
Candidate `8fd4adc`: 80/80 focused AI/room regressions; 86/86 curated chat classifications; 600 paired 1.9.1 vs 3.0 matches and 300 3.0 self-play games finished with natural convergence, zero illegal actions and zero fallbacks; two 86-room in-process sweeps from 3–10 seats passed, including fresh directed replies and typed context. Performance gate NOT PASS for large concurrency (10×10 room discussion/vote p95 733ms, max 1851ms, second run local peak RSS 170MiB). Functional scope PASS; real-player/browser/socket/Render acceptance NOT_RUN; Production NOT_READY and feature flag remains off. See [AI 3.0 detailed acceptance](the-last-moon-ai30-acceptance.md). No gameplay or release changes.


### Experimental AI 3.1 — performance stabilization — 2027-01-01
Cached public-claim review within each vote forecast, scaled larger online tables to 64/48/32 samples, and scheduled costly work round-robin (soft 80ms, at most four rooms per 250ms sweep, one costly job per room). 83/83 focused tests, 86/86 language cases and two further 86-room sweeps passed. Comparable CPU 41.22→25.02s, worst 10×10 batch 1851.43→128.41ms, but peak RSS 170→239.6MiB. Local scheduling gate PASS; live server capacity, human beta and larger-table strategy NOT_RUN. Feature remains gated, no Production/Local changes. [Performance report](the-last-moon-ai31-performance.md).


### Experimental AI 3.2 — memory and resource lifecycle — 2027-01-01
Reused forecast scratch buffers, removed redundant internal history clones, admitted only due discussion/vote work, and released private bot state when discussion/game ends or room is deleted/closed. 85/85 tests, 86/86 language cases, 624/624 identical seeded complete forecast results against AI 3.1, two 86-room sweeps passed. Peak RSS 234.67→168.50/176.83MiB; zero batches >250ms. Local resource improvement PASS; actual Render/browser/socket/human beta and large-table strategy NOT_RUN. Feature remains disabled, unmerged, no Local/rule/Production changes. [AI 3.2 report](the-last-moon-ai32-memory.md).


### AI 3.2 production rollout (2027-01-01)
- Merge the reviewed AI 3.2 experiment into `main`, preserving the shared online connection status UI.
- Enable advanced online bots on the existing Render service with `LAST_MOON_AI2=1`; retain the feature flag as a rollback switch (`0`). Local/default environments remain opt-in.
- Prior deterministic and simulated room QA is not a substitute for live human/socket testing or Render capacity measurement. Verify production deployments independently.


### Online round-table presentation — 2027-01-01
- Viewer seat anchors at six o'clock; other seats use evenly spaced circular positions for 3–10 seats, without changing engine indices, target IDs or information visibility. Three center cards stay inside the circular table.
- Online village time is shown by the existing analog dial alone (22:00–06:00); the server-derived action timer renders in the middle of the table, including narration/pause feedback. It is removed at dawn. Preserve local NightCycle and all bot/room behavior.
- Retain private role, observations, chat, votes, results, shared connection component and bilingual labels. Compact layout for mobile and high seat counts.


### Online lobby parity — 2027-01-01
- Reuse the full shared RoomEntry with public/private selection and public room list refreshed by the existing room connection; retain six-character invites and private default.
- Validate visibility server-side; reuse the shared list filter and minimal code/seat projection. WaitingRoom displays the actual room visibility. No change to Local, AI, role setup or match timing.
- Cover public discovery, private exclusion, invalid visibility, occupancy, full/offline rooms and start hiding in the existing online/socket CI suites.
