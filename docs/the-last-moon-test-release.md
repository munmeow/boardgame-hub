# Test & Release — the-last-moon
Commit: pending | Date: 2026-12-31 | Reviewer: pending | Environment: Preview (not provisioned)
- [x] GDD v1.1 — core rules and owner settings approved
- [ ] Remaining technical policies and preset balance reviewed
- [ ] Custom deck: 15-card inventory, 11 roles, N+3, wolf minimum, Mason pair, Insomniac dependency
- [ ] Night: eight role groups, lone wolf peek always available, no Doppelgänger
- [ ] Vote: editable before confirmation, sealed after, tied maximum >1, no deaths at maximum 1, Hunter and all eliminated roles resolved
- [ ] Unlimited discussion; unanimous ready only; no automatic deadline
- [ ] Integrated discussion text chat: room isolation, safe rendering, rate/length limits
- [ ] Narrator: VI/EN text and voice, mute, no secret leakage
- [ ] Reconnect: pause, 120s grace, same seat restore, expiry abort
- [ ] Engine contract, unit, simulation
- [ ] Headless complete match (Local UI out of scope)
- [ ] Online 3–10 clients
- [ ] Private view, reconnect, stale/duplicate, rematch
- [ ] VI/EN, How to Play, responsive 390/1440
- [ ] Keyboard, focus, reduced motion, asset rights
- [ ] Regression, fast gate, simulations
- [ ] Preview độc lập
- [ ] Vercel deployment verified
- [ ] Render deployment verified
- [ ] Production smoke
- [ ] Docs/release note
## Evidence
| Check | Command/scenario | Result | Evidence/seed |
|---|---|---|---|
| GDD | Handbook/template review | Core rules approved | [GDD](the-last-moon.md) |
| Engine | Fixed seed, actions, card conservation, all endgame cases | Not run | Pending |
| Secrecy | Private projection and transport metadata | Not run | Pending |
| Online | 3–10 clients, disconnect, abort, restart, rematch | Not run | Pending |
| Regression | bash scripts/qa/framework-gate.sh fast; simulations | Not run | Pending |
## Exceptions / known issues
Core rules and selected room policies approved; no implementation or deployments. Chat limits/retention, preset balance, night/vote timeout and room TTL details remain under review; unlimited discussion must not be auto-ended. Night timing and privacy transport feasibility need review. Local mode excluded by owner. No AI/history proposed.
## Rollback
Before release record exact compatible frontend/backend SHAs, deployment IDs and DB backup/migration compatibility. Restore compatible versions and verify hub, health, namespace and isolated room; never reset production DB.


## Owner-approved fixed night timeline (supersedes earlier night timing)
Online only. Only waking role types included in the public configured deck receive a slot, in canonical order, 15 seconds each. Total active night time is 15 seconds multiplied by the number of selected waking role types (maximum 120 seconds). Roles dealt exclusively to the center and early confirmations never shorten a configured slot. Unselected roles receive no slot. Server monotonic deadlines alone close slots; pause on reconnect and resume remaining time. On timeout acknowledge recognition roles, skip optional skills, randomly swap Drunk with one center card using server RNG, and record Insomniac's observation. No public actor IDs or completion metadata. Tests must verify exactly one slot per configured waking role type regardless of deal, timeout behavior and reconnect timing. Server scheduler and transport verification remain pending.


## Approved basic AutoBot takeover (supersedes disconnect-abort policy)
After 120 seconds of reconnect grace, a disconnected seat is controlled by a basic rule-based bot, not removed. Reconnecting restores human control without undoing actions. No lobby bots or simulated chat. Bot uses only seat projection and injected RNG, acknowledges recognition, chooses legal random night targets, auto-readies discussion and votes using observed roles or random fallback. Online human timeouts retain previous defaults. Server integration must resume the paused clock when all remaining seats are connected or under takeover; do not shorten configured night slots. Test reconnect, takeover, privacy, legal actions and no duplicate actions. Bot policy implemented; room integration pending.

## Local Pass & Play QA plan (not run)
- [ ] Local route and offline setup: 3–10 seats, at least one human, mixed bot/human configurations.
- [ ] Handoff never renders private information, including after tab blur; no observer audio; every human gets the same neutral handoff regardless of eligibility.
- [ ] Legal action only, explicit completion, bot private projection only, phase progression, results, rematch and exit.
- [ ] EN/VI, mobile, default deck, no persistence, no network calls from the local controller.
- [ ] Online regression: no change to authoritative room and timing. No new tests executed; evidence remains pending.
