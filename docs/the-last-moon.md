# GDD — The Last Moon
Status: Production · Phase 8.0 | Rules v1.1.0 | Owner: munmeow | Game ID: the-last-moon

[Player guide](the-last-moon-how-to-play.md) · [Release evidence](the-last-moon-test-release.md) · [Development log](the-last-moon-progress.md)
## Identity
Social deduction, 3–10 players, 5–10 minutes typical, no discussion time limit, dark fantasy, VI/EN. Original art, text, audio and branding; no copied commercial assets. Record asset provenance before release.
## Scope
Local Pass & Play (at least one human, optional basic bots) and public/private Online rooms share one engine. Online bots only take over abandoned seats. No accounts, spectators, ranking service or permanent match history.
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
Select exactly N+3 cards within inventory, at least one wolf card, unique player IDs. The default decks use the first N+3 entries of [werewolf, werewolf, seer, robber, troublemaker, villager, minion, drunk, insomniac, hunter, tanner, villager, villager]. Shuffle using injected RNG; deal one per seat and three indexed center slots. No player starts first; night order fixed. Custom decks supported: public role counts, inventory limits, Mason count 0 or 2, Insomniac requires Robber or Troublemaker. Default decks above retained as provisional presets pending playtest; Mason pair available in custom decks. At least one wolf card does not guarantee a player wolf.
## State & Turn
Serializable state: players, original role assignments, current card positions, phase, night step, private observations, confirmed reveals, discussion readiness, sealed votes, results. No clock in engine. Reveal original role (simultaneous confirmations), night steps (sequential for active role; absent actors require no input; wolves and masons acknowledge simultaneously), discussion (unlimited, unanimous ready), vote (private editable selection until explicit confirmation, then sealed and immutable), resolve (automatic), finished. Online publishes the configured role slot and remaining time, never which seat holds the role. Night observations and sealed ballots stay private. A role dealt only to the center still consumes its configured slot.
## Action matrix
| Action | Actor/phase | Preconditions | State changes | Invalid cases |
|---|---|---|---|---|
| confirmRole | own reveal | not confirmed | mark confirmed | duplicate |
| wolfAcknowledge / wolfPeek | original wolf/night 1 | lone wolf always has the option to peek at one center card; valid center index | private observation, complete | other role, second peek |
| minionAcknowledge | original minion/night 2 | active | privately see original wolves, complete | wrong phase |
| masonAcknowledge | original mason/night 3 | active | privately see other original masons, complete | wrong phase |
| seerPlayer / seerCenter / skip | original seer/night 4 | one other seat OR two distinct center slots | private current cards, complete | self, mixed targets, duplicate |
| robberSwap / skip | original robber/night 5 | other seat | swap current cards, privately see new own card | self |
| troublemakerSwap / skip | original troublemaker/night 6 | two distinct other seats | swap current cards, no reveal | self, duplicate |
| drunkSwap | original drunk/night 7 | one center slot | swap, no reveal | invalid index, skip |
| insomniacAcknowledge | original insomniac/night 8 | active | privately see current own card | wrong role |
| readyDiscussion | discussion | not ready | mark ready | duplicate |
| vote | vote | other valid seat, not confirmed | seal final vote after explicit confirmation; draft selection stays client-side | self, duplicate, malformed |
The engine validates actions in both modes. Online checks membership, match and revision on the server. Invalid moves do not apply. Timing may still advance independently. No generic pass.
## Scoring & Endgame
All votes equal; no self-vote. If maximum votes <2, nobody eliminated; otherwise all tied maximum targets eliminated. If final hunter eliminated, also eliminate their voted target (no recursive hunter because one card). If at least one final player wolf eliminated, village wins; if wolves present and none eliminated, wolf team wins unless tanner eliminated. If no player wolf, village wins only if nobody eliminated; minion wins if a non-minion player eliminated and no tanner eliminated. Tanner wins iff eliminated; if tanner and wolf both eliminated, village and tanner win; if tanner alone (or with non-wolf) eliminated, tanner wins alone. If no winner, all lose. Score 1 for winner, 0 otherwise; winners rank 1, losers rank 1+winner count (all rank 1 with score 0 if no winners, UI explicitly no winner). No cumulative points. Reveal original/final roles, swaps, votes and winners only after resolution.
## Edge cases
All wolves in center; lone wolf; minion without wolf; hunter target already eliminated; tied maximum; all votes one each; tanner and wolf both eliminated; role swap into center; inactive night role auto-skip; invalid player counts/decks; duplicate actions; no legal deadlock: mandatory actions always have valid target with N>=3. A disconnect follows the recovery policy below.
## Online policy
Online public and private rooms have 3–10 seats and a six-character code. Public rooms are discoverable only while waiting, with an available seat and at least one connected human; private rooms are accessible by invitation/code only. The shared room list exposes code and occupied seats, not player identities or game state. Only non-host human players must be ready; all human seats must be connected and bots are automatically ready. The host can start without pressing Ready. Joining or changing the deck resets readiness. The host starts the match and can return the group to the lobby after results. Rematch clears the online deck configuration, chat and ready flags.

During a match, connection loss pauses play for up to 120 seconds per missing seat. The server resumes the remaining night time when all missing seats return or pass to bots. Explicit leave forfeits the seat immediately. Host duties transfer to the first connected eligible seat after departure or grace expiry. In the lobby the host can remove expired seats. A valid session resumes its own seat and replaces any earlier connection. Actions already taken remain final.

Discussion has no deadline. All players must confirm readiness. Room chat is limited to discussion, 500 characters per message, at least 750 ms between sends per seat and up to 200 messages per room. Chat is hidden after discussion. No automatic voting timer for connected humans.

[Room implementation](../apps/server/src/the-last-moon-rooms.mjs) uses in-memory rooms. Waiting and finished rooms expire after 30 minutes of inactivity. Server restarts lose these rooms. The shared SQLite facilities do not persist this game's sessions.
## UX & Theme
Hub → Overview/How to Play → Local setup or Online lobby → private reveal/night → discussion → vote → MatchResults/rematch. Inter shared typography, scoped dark #10141F, surface #202838, gold #C5A46D, wolf #A83E46, text #D9E2EC; verify AA, labels not color alone, 44px touch targets, focus, reduced motion, 390/1440. Desktop central seats and three center cards; mobile compact seats and action bar. VI/EN complete keys, no reset on language change. Original art and audio; text narration with optional device speech, audio mute control, no secret role information in public narration; audio implementation separate from engine.
## Card visual specification (approved)
Minimalist Silhouette / flat vector, original geometric character silhouettes with recognizable attributes, 2:3 card ratio, thin border, no texture or complex shadows, 2–3 artwork colors. Background #10141F, card #1B2331, village #B4C9DB, wolf #E28B8B, neutral #BCA2D9, back #C5A46D. Keep existing UI theme tokens separate. Use shared Inter typography and localized live text (not embedded in SVG). Card front: night order where applicable, team marker with non-color label, large illustration, role name; ability description in separate accessible detail panel. Identical back for every role and instance, crescent moon emblem, no secret identifiers in public markup. SVG artwork original, no external dependencies. See [card artwork specification](the-last-moon-cards.md). Implement presentation after engine gate; verify contrast, small-size recognition, VI/EN, mobile and hidden-card privacy.
## Test plan
See the [release matrix](the-last-moon-test-release.md) for evidence, remaining checks and recovery instructions.
## Decisions
| Date | Decision | Reason | Approver |
|---|---|---|---|
| 2026-12-31 | The Last Moon, one-night-inspired mechanics, original content/assets, Local + Online | user selection | project owner |
| 2026-12-31 | Exclude Doppelgänger; add Mason; all tied highest vote targets die if maximum >1, otherwise none; resolve all eliminated roles | owner instruction | project owner |
| 2026-12-31 | 3–10, lone wolf peek always available, default/custom decks, at least one wolf card, unlimited discussion, unanimous ready, editable vote before confirmation, online text chat, 120s reconnect, text/voice narrator with mute | owner selection | project owner |
| 2026-12-31 | Minimalist Silhouette card design, 2:3, SVG, shared Inter, team accents and identical crescent back | owner approval | project owner |
| 2026-12-31 | Local Pass & Play added to the original Online scope | scope revision | project owner |
| 2026-12-31 | 15 seconds per configured waking role online and basic bot takeover after grace | timing and recovery | project owner |
Reference: One Night Ultimate Werewolf, Bézier Games (2015), six-page role reference supplied by owner; pages 2–6 for role constraints and order. Voting rule supplied explicitly by owner. No original assets copied.
Preset balance remains subject to playtesting. The implementation and release evidence are tracked separately.


## Owner-approved fixed night timeline (supersedes earlier night timing)
Online only. Only waking role types included in the public configured deck receive a slot, in canonical order, 15 seconds each. Total active night time is 15 seconds multiplied by the number of selected waking role types (maximum 120 seconds). Roles dealt exclusively to the center and early confirmations never shorten a configured slot. Unselected roles receive no slot. Server monotonic deadlines alone close slots; pause on reconnect and resume remaining time. On timeout acknowledge recognition roles, skip optional skills, randomly swap Drunk with one center card using server RNG, and record Insomniac's observation. No public actor IDs or completion metadata.


## Approved basic AutoBot takeover (supersedes disconnect-abort policy)
After 120 seconds of reconnect grace, a disconnected seat is controlled by a basic rule-based bot, not removed. Reconnecting restores human control without undoing actions. No lobby bots or simulated chat. Bot uses only seat projection and injected RNG, acknowledges recognition, chooses legal random night targets, auto-readies discussion and votes using observed roles or random fallback. Online human timeouts retain previous defaults.

## Owner-approved scope update: Local Pass & Play — 2026-12-31
Supersedes the Online-only scope. Local and Online share the existing engine. Local supports 3–10 configurable seats including basic bots and at least one human; bots use the existing private-view policy. Local uses trusted device memory only, neutral handoff screens, private action confirmation, hidden cards during device transfer and physical group discussion. Each human receives a private window per phase/slot regardless of eligibility. Local progression waits for explicit handoffs, not the Online 15-second deadline; online timing, reconnect and room policies are unchanged. No persistent match history. Local discussion uses preset questions and rule-based replies. Same-device privacy is UI-level only, not protection against developer tools or other people looking at the screen.

## Local setup follow-up
Local setup now supports default or customized deck via existing engine validation. Seat-count changes reset custom configuration; rematch preserves the applied deck and roster, with a fresh deal. The bot policy remains unchanged.

## Phase 8.1 · Public night cycle
The 22:00–06:00 dial spans 480 simulated minutes. Online interpolates over the public opening narration and every configured role's wake cue, independent 15-second action window and sleep cue, including roles held only in the center. Role segments can differ in total length because recorded cues differ. The central action countdown reflects the server deadline; early completion cannot shorten it. Pauses freeze both clocks, and reconnect restores the authoritative timeline. Only the transition to discussion announces 06:00. Local advances by handoff and opening a private window for each human, regardless of eligibility. The display never drives the engine.

## Online deck selection — 2027-01-01
Owner-approved lobby policy, independent of Local/shared engine validation. Three seats use exactly two Werewolves, Seer, Robber, Troublemaker and Villager. Four seats default to Classic (two Werewolves, Seer, Robber, Troublemaker, two Villagers); alternatives are More Bluffing (two Werewolves, Seer, Robber, Troublemaker, Tanner, Drunk) and Solo-Wolf (Werewolf, Minion, Seer, Robber, Troublemaker, Insomniac, Tanner). Keep the current lobby editor and +/- controls: all changes disabled at three seats; at four seats common role minima are locked and drafts must be completable to a permitted pool. Apply only exact pools. From five to ten seats, existing unrestricted legal customization and defaults remain. The server independently checks the policy on configure and start. No change to Local or engine rules.

### V5.5.3 Local privacy boundary (2027-01-03)

An explicitly opened private window is scoped to one round/phase/slot/seat and revoked on hide, blur, hidden visibility, pagehide, persisted pageshow, Escape, transfer or exit. Reopening requires a fresh ticket and preserves only that seat's previously acknowledged view. The last voter can view their own sealed ballot without seeing the resolution before the public results. No role, hidden observation, vote, ticket, or match snapshot is persisted. Public progress and narration remain unchanged, and these UI protections do not prevent developer tools, observation of the physical screen, or OS/browser screenshot capture.
