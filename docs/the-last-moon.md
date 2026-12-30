# GDD — The Last Moon
Status: Draft (rules approval pending) | Version: 1.0.0-draft | Owner: munmeow | Game ID: the-last-moon
## Identity
Social deduction, 3–10 players, 5–10 minutes target, dark fantasy, VI/EN. Original art, text, audio and branding; no copied commercial assets. Record asset provenance before release.
## Scope
Local pass-and-play first; Online multiplayer second. No AI, accounts, ranking or persistent match history in v1 (proposed). Shared Framework V2 engine. No changes to existing game rules or architecture.
## Objective & Components
Final role determines team and victory; original role determines night action. Unique card instance IDs, role IDs stable, data version 1.
| Role ID | Count | Team | Night order |
|---|---:|---|---:|
| werewolf | 2 | wolf | 1 |
| minion | 1 | wolf | 2 |
| seer | 1 | village | 3 |
| robber | 1 | village | 4 |
| troublemaker | 1 | village | 5 |
| drunk | 1 | village | 6 |
| insomniac | 1 | village | 7 |
| hunter | 1 | village | — |
| tanner | 1 | neutral | — |
| villager | 3 | village | — |
## Setup
Select exactly N+3 cards within inventory, at least one wolf card, unique player IDs, no bots. Proposed default decks use the first N+3 entries of [werewolf, werewolf, seer, robber, troublemaker, villager, minion, drunk, insomniac, hunter, tanner, villager, villager]. Shuffle using injected RNG; deal one per seat and three indexed center slots. No player starts first; night order fixed. Custom decks deferred pending approval.
## State & Turn
Serializable state: players, original role assignments, current card positions, phase, night step, private observations, confirmed reveals, discussion readiness, sealed votes, results. No clock in engine. Reveal original role (simultaneous confirmations), night steps (sequential for active role; automatic skip if absent; wolves acknowledge simultaneously), discussion (simultaneous ready), vote (simultaneous sealed), resolve (automatic), finished. Local presents identical neutral handoff screens for every seat at every night step, including inactive seats, without revealing action count or role. Online public projection hides night step, actor IDs, private readiness and observations; use generic night status. Verify transport metadata does not leak roles; fixed-duration public night windows proposed, subject to technical feasibility and approval. No future RNG exposed. One round only.
## Action matrix
| Action | Actor/phase | Preconditions | State changes | Invalid cases |
|---|---|---|---|---|
| confirmRole | own reveal | not confirmed | mark confirmed | duplicate |
| wolfAcknowledge / wolfPeek | original wolf/night 1 | peek only if sole wolf; valid center index | private observation, complete | other role, second peek |
| minionAcknowledge | original minion/night 2 | active | privately see original wolves, complete | wrong phase |
| seerPeek / skip | original seer/night 3 | one other seat OR two distinct center slots | private current cards, complete | self, mixed targets, duplicate |
| robberSwap / skip | original robber/night 4 | other seat | swap current cards, privately see new own card | self |
| troublemakerSwap / skip | original troublemaker/night 5 | two distinct other seats | swap current cards, no reveal | self, duplicate |
| drunkSwap | original drunk/night 6 | one center slot | swap, no reveal | invalid index, skip |
| insomniacAcknowledge | original insomniac/night 7 | active | privately see current own card | wrong role |
| readyDiscussion | discussion | not ready | mark ready | duplicate |
| vote | vote | other valid seat, not voted | seal vote | self, duplicate, malformed |
All actions validated server-side; invalid actions leave state unchanged. Automatic transitions only through advance or deterministic action completion per contract. No generic pass.
## Scoring & Endgame
All votes equal; no self-vote. If maximum votes <2, nobody eliminated; otherwise all tied maximum targets eliminated. If final hunter eliminated, also eliminate their voted target (no recursive hunter because one card). If at least one final player wolf eliminated, village wins; if wolves present and none eliminated, wolf team wins unless tanner eliminated. If no player wolf, village wins only if nobody eliminated; minion wins if a non-minion player eliminated and no tanner eliminated (proposed). Tanner wins iff eliminated; if tanner and wolf both eliminated, village and tanner win; if tanner alone (or with non-wolf) eliminated, tanner wins alone. If no winner, all lose. Score 1 for winner, 0 otherwise; winners rank 1, losers rank 1+winner count (all rank 1 with score 0 if no winners, UI explicitly no winner). No cumulative points. Reveal original/final roles, swaps, votes and winners only after resolution.
## Edge cases
All wolves in center; lone wolf; minion without wolf; hunter target already eliminated; tied maximum; all votes one each; tanner and wolf both eliminated; role swap into center; inactive night role auto-skip; invalid player counts/decks; duplicate actions; no legal deadlock: mandatory actions always have valid target with N>=3. Abort on unrecoverable disconnect (not scored); no invented votes or bot takeover.
## Online policy
Proposed private rooms 3–10, six-character code, host starts only when all ready; transfer host to earliest connected seat when host leaves; 120s reconnect grace, 30min idle TTL outside active match, 2h hard TTL, no takeover. During match disconnect pauses progression, resume same seat with session replacement and private snapshot; explicit leave or expired grace aborts unscored match. Host cannot inspect secrets or force votes. Discussion target 3 minutes, ready can end early; proposed timeout behavior: discussion closes automatically via trusted server event/adapter, night/vote timeout pauses then aborts rather than inventing moves. Exact timing and adapter compatibility pending review; no shared contract changes without approval. Rematch fresh RNG and match ID, reset ready. Separate namespace, reuse room lifecycle/connection/dispatch; SQLite persistence proposed, private DB, no secrets in logs or public snapshots. Local no persistence of secret state, reload abandons match; device owner can inspect memory, privacy is casual handoff only.
## UX & Theme
Hub → Overview/How to Play → Setup or Room Entry/Waiting Room → private reveal/night → discussion → vote → MatchResults/rematch. Inter shared typography, scoped dark #10141F, surface #202838, gold #C5A46D, wolf #A83E46, text #D9E2EC; verify AA, labels not color alone, 44px touch targets, focus, reduced motion, 390/1440. Desktop central seats and three center cards; mobile player strip and action bar. VI/EN complete keys, no reset on language change. Original art and audio; optional narration not required for engine.
## Test plan
Given fixed seed, setup repeats and preserves N+3 unique cards; each legal action changes only intended fields; invalid actor/payload/duplicate leaves state unchanged; original-role order survives swaps; projections exclude other private roles/votes/observations and metadata leaks; test all endgame cases above, abort and rematch; seed simulations 3–10 bounded; local handoff and full match; online 3–10 independent clients, reconnect/reload, stale/duplicate, host transfer, restart, expiry, abort; VI/EN, 390/1440, regression, fast gate and simulations. Preview isolated frontend/backend/DB; production only after approval and evidence. No tests run yet.
## Decisions
| Date | Decision | Reason | Approver |
|---|---|---|---|
| 2026-12-31 | The Last Moon, one-night-inspired mechanics, original content/assets, Local + Online | user selection | project owner |
| 2026-12-31 | slug, deck, role details, win edge cases, timers, room policy, no AI/history, theme | proposed defaults | pending |
Gate 1 remains open until rules and policies approved. No engine implementation yet.
