# GDD — The Last Moon
Status: Core rules approved; implementation details pending | Version: 1.1.0 | Owner: munmeow | Game ID: the-last-moon
## Identity
Social deduction, 3–10 players, 5–10 minutes typical, no discussion time limit, dark fantasy, VI/EN. Original art, text, audio and branding; no copied commercial assets. Record asset provenance before release.
## Scope
Online multiplayer only; no Local mode. Owner-approved exception to Local-first playbook; headless engine tests remain mandatory. No AI, accounts, ranking or persistent match history in v1 (proposed). Shared Framework V2 engine. No changes to existing game rules or architecture.
## Objective & Components
Final role determines team and victory; original role determines night action. 15 cards, 11 role types; Doppelgänger excluded. Unique card instance IDs, role IDs stable, data version 1.
| Role ID | Count | Team | Night order |
|---|---:|---|---:|
| werewolf | 2 | wolf | 1 |
| minion | 1 | wolf | 2 |
| mason | 2 | village | 3 |
| seer | 1 | village | 4 |
| robber | 1 | village | 5 |
| troublemaker | 1 | village | 6 |
| drunk | 1 | village | 7 |
| insomniac | 1 | village | 8 |
| hunter | 1 | village | — |
| tanner | 1 | neutral | — |
| villager | 3 | village | — |
## Setup
Select exactly N+3 cards within inventory, at least one wolf card, unique player IDs, no bots. Proposed default decks use the first N+3 entries of [werewolf, werewolf, seer, robber, troublemaker, villager, minion, drunk, insomniac, hunter, tanner, villager, villager]. Shuffle using injected RNG; deal one per seat and three indexed center slots. No player starts first; night order fixed. Custom decks supported: public role counts, inventory limits, Mason count 0 or 2, Insomniac requires Robber or Troublemaker. Default decks above retained as provisional presets pending playtest; Mason pair available in custom decks. At least one wolf card does not guarantee a player wolf.
## State & Turn
Serializable state: players, original role assignments, current card positions, phase, night step, private observations, confirmed reveals, discussion readiness, sealed votes, results. No clock in engine. Reveal original role (simultaneous confirmations), night steps (sequential for active role; automatic skip if absent; wolves and masons acknowledge simultaneously), discussion (unlimited, unanimous ready), vote (private editable selection until explicit confirmation, then sealed and immutable), resolve (automatic), finished. Online public projection hides night step, actor IDs, private readiness and observations; use generic night status. Verify transport metadata does not leak roles; fixed-duration public night windows proposed, subject to technical feasibility and approval. No future RNG exposed. One round only.
## Action matrix
| Action | Actor/phase | Preconditions | State changes | Invalid cases |
|---|---|---|---|---|
| confirmRole | own reveal | not confirmed | mark confirmed | duplicate |
| wolfAcknowledge / wolfPeek | original wolf/night 1 | lone wolf always has the option to peek at one center card; valid center index | private observation, complete | other role, second peek |
| minionAcknowledge | original minion/night 2 | active | privately see original wolves, complete | wrong phase |
| masonAcknowledge | original mason/night 3 | active | privately see other original masons, complete | wrong phase |
| seerPeek / skip | original seer/night 4 | one other seat OR two distinct center slots | private current cards, complete | self, mixed targets, duplicate |
| robberSwap / skip | original robber/night 5 | other seat | swap current cards, privately see new own card | self |
| troublemakerSwap / skip | original troublemaker/night 6 | two distinct other seats | swap current cards, no reveal | self, duplicate |
| drunkSwap | original drunk/night 7 | one center slot | swap, no reveal | invalid index, skip |
| insomniacAcknowledge | original insomniac/night 8 | active | privately see current own card | wrong role |
| readyDiscussion | discussion | not ready | mark ready | duplicate |
| vote | vote | other valid seat, not confirmed | seal final vote after explicit confirmation; draft selection stays client-side | self, duplicate, malformed |
All actions validated server-side; invalid actions leave state unchanged. Automatic transitions only through advance or deterministic action completion per contract. No generic pass.
## Scoring & Endgame
All votes equal; no self-vote. If maximum votes <2, nobody eliminated; otherwise all tied maximum targets eliminated. If final hunter eliminated, also eliminate their voted target (no recursive hunter because one card). If at least one final player wolf eliminated, village wins; if wolves present and none eliminated, wolf team wins unless tanner eliminated. If no player wolf, village wins only if nobody eliminated; minion wins if a non-minion player eliminated and no tanner eliminated. Tanner wins iff eliminated; if tanner and wolf both eliminated, village and tanner win; if tanner alone (or with non-wolf) eliminated, tanner wins alone. If no winner, all lose. Score 1 for winner, 0 otherwise; winners rank 1, losers rank 1+winner count (all rank 1 with score 0 if no winners, UI explicitly no winner). No cumulative points. Reveal original/final roles, swaps, votes and winners only after resolution.
## Edge cases
All wolves in center; lone wolf; minion without wolf; hunter target already eliminated; tied maximum; all votes one each; tanner and wolf both eliminated; role swap into center; inactive night role auto-skip; invalid player counts/decks; duplicate actions; no legal deadlock: mandatory actions always have valid target with N>=3. Abort on unrecoverable disconnect (not scored); no invented votes or bot takeover.
## Online policy
Proposed private rooms 3–10, six-character code, host starts only when all ready; transfer host to earliest connected seat when host leaves; 120s reconnect grace, 30min idle TTL outside active match, 2h hard TTL outside active match only (proposed adjustment to preserve unlimited discussion), no takeover. During match disconnect pauses progression, resume same seat with session replacement and private snapshot; explicit leave or expired grace aborts unscored match. Host cannot inspect secrets or force votes. Discussion has no deadline and ends only when every player confirms readiness. Online text chat during discussion, server-authorized room membership, plain text rendering, bounded message length/rate, no role metadata; exact limits and retention pending implementation review. No automatic discussion transition or invented votes. Night/vote timeout policy and adapter compatibility pending review; no shared contract changes without approval. Rematch fresh RNG and match ID, reset ready. Separate namespace, reuse room lifecycle/connection/dispatch; SQLite persistence proposed, private DB, no secrets in logs or public snapshots. No Local mode; reload uses authenticated online resume.
## UX & Theme
Hub → Overview/How to Play → Room Entry/Waiting Room → private reveal/night → discussion → vote → MatchResults/rematch. Inter shared typography, scoped dark #10141F, surface #202838, gold #C5A46D, wolf #A83E46, text #D9E2EC; verify AA, labels not color alone, 44px touch targets, focus, reduced motion, 390/1440. Desktop central seats and three center cards; mobile player strip and action bar. VI/EN complete keys, no reset on language change. Original art and audio; automatic narrator with text and spoken guidance, audio mute control, no secret role information in public narration; audio implementation separate from engine.
## Card visual specification (approved)
Minimalist Silhouette / flat vector, original geometric character silhouettes with recognizable attributes, 2:3 card ratio, thin border, no texture or complex shadows, 2–3 artwork colors. Background #10141F, card #1B2331, village #B4C9DB, wolf #E28B8B, neutral #BCA2D9, back #C5A46D. Keep existing UI theme tokens separate. Use shared Inter typography and localized live text (not embedded in SVG). Card front: night order where applicable, team marker with non-color label, large illustration, role name; ability description in separate accessible detail panel. Identical back for every role and instance, crescent moon emblem, no secret identifiers in public markup. SVG artwork original, no external dependencies. See [card artwork specification](the-last-moon-cards.md). Implement presentation after engine gate; verify contrast, small-size recognition, VI/EN, mobile and hidden-card privacy.
## Test plan
Given fixed seed, setup repeats and preserves N+3 unique cards; each legal action changes only intended fields; invalid actor/payload/duplicate leaves state unchanged; original-role order survives swaps; projections exclude other private roles/votes/observations and metadata leaks; test Mason pair and recognition, custom deck validation, lone wolf peek, unlimited discussion and unanimous readiness, editable draft and immutable confirmed vote, chat isolation and narration mute; test all endgame cases above, abort and rematch; seed simulations 3–10 bounded; online 3–10 independent clients, reconnect/reload, stale/duplicate, host transfer, restart, expiry, abort; VI/EN, 390/1440, regression, fast gate and simulations. Preview isolated frontend/backend/DB; production only after approval and evidence. No tests run yet.
## Decisions
| Date | Decision | Reason | Approver |
|---|---|---|---|
| 2026-12-31 | The Last Moon, one-night-inspired mechanics, original content/assets, Local + Online | user selection | project owner |
| 2026-12-31 | Exclude Doppelgänger; add Mason; all tied highest vote targets die if maximum >1, otherwise none; resolve all eliminated roles | owner instruction | project owner |
| 2026-12-31 | 3–10, lone wolf peek always available, default/custom decks, at least one wolf card, unlimited discussion, unanimous ready, editable vote before confirmation, online text chat, 120s reconnect, text/voice narrator with mute | owner selection | project owner |
| 2026-12-31 | Minimalist Silhouette card design, 2:3, SVG, shared Inter, team accents and identical crescent back | owner approval | project owner |
| 2026-12-31 | Online only; no Local mode | owner instruction | project owner |
| 2026-12-31 | Preset balance, chat limits/retention, night/vote timeout, room TTL details, no AI/history, theme | proposed defaults / technical review | pending |
Reference: One Night Ultimate Werewolf, Bézier Games (2015), six-page role reference supplied by owner; pages 2–6 for role constraints and order. Voting rule supplied explicitly by owner. No original assets copied.
Gate 1 core rules approved; remaining technical details and preset balance to review before affected implementation. No engine implementation yet.


## Owner-approved fixed night timeline (supersedes earlier night timing)
Online only. Only waking role types included in the public configured deck receive a slot, in canonical order, 15 seconds each. Total active night time is 15 seconds multiplied by the number of selected waking role types (maximum 120 seconds). Roles dealt exclusively to the center and early confirmations never shorten a configured slot. Unselected roles receive no slot. Server monotonic deadlines alone close slots; pause on reconnect and resume remaining time. On timeout acknowledge recognition roles, skip optional skills, randomly swap Drunk with one center card using server RNG, and record Insomniac's observation. No public actor IDs or completion metadata. Tests must verify exactly one slot per configured waking role type regardless of deal, timeout behavior and reconnect timing. Server scheduler and transport verification remain pending.


## Approved basic AutoBot takeover (supersedes disconnect-abort policy)
After 120 seconds of reconnect grace, a disconnected seat is controlled by a basic rule-based bot, not removed. Reconnecting restores human control without undoing actions. No lobby bots or simulated chat. Bot uses only seat projection and injected RNG, acknowledges recognition, chooses legal random night targets, auto-readies discussion and votes using observed roles or random fallback. Online human timeouts retain previous defaults. Server integration must resume the paused clock when all remaining seats are connected or under takeover; do not shorten configured night slots. Test reconnect, takeover, privacy, legal actions and no duplicate actions. Bot policy implemented; room integration pending.

## Owner-approved scope update: Local Pass & Play — 2026-12-31
Supersedes the Online-only scope. Local and Online share the existing engine. Local supports 3–10 configurable seats including basic bots and at least one human; bots use the existing private-view policy. Local uses trusted device memory only, neutral handoff screens, private action confirmation, hidden cards during device transfer and physical group discussion. Each human receives a private window per phase/slot regardless of eligibility. Local progression waits for explicit handoffs, not the Online 15-second deadline; online timing, reconnect and room policies are unchanged. No persistent match history. Default deck for the first local increment; local custom setup and richer bot dialogue are not in scope yet. Same-device privacy is UI-level only, not protection against developer tools or other people looking at the screen.

## Local setup follow-up
Local setup now supports default or customized deck via existing engine validation. Seat-count changes reset custom configuration; rematch preserves the applied deck and roster, with a fresh deal. The bot policy remains unchanged.
