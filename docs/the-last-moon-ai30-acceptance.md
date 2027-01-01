# The Last Moon — AI 3.0 acceptance / Nghiệm thu AI 3.0

Date: 2027-01-01 (Asia/Ho_Chi_Minh). Candidate: `8fd4adc0ece1456f182d30acaee54c5db5135bdb` on the experimental branch. Baseline: AI 1.9.1 `7d07479dcd6005a41693b1da7fb09e0e22030d02`.

**Decision: functional QA PASS for the executed scope; high-concurrency performance NOT PASS; Production release NOT READY.** The feature flag stays off by default. No gameplay code was changed during this acceptance. Real-player/browser/network/render-server acceptance is still pending.

## Environment and evidence

Node 24.24.0, isolated extracted repository workspace, engine JS previously built for the extracted workspace. Candidate core AI modules and room-service SHA verified against GitHub; engine TS matches candidate contents apart from trailing newline. Baseline discussion module SHA verified. No production room or live Render access, no full monorepo build. Server tests exercise the room class in-process, not actual socket/browser traffic. Benchmark CPU/RSS are local process values, not Render capacity. Simulation clocks advance artificially; durations are computing time and do not describe real match duration.

| Gate | Result |
|---|---|
| Focused regression suite (AI + online room) | 80/80 PASS, zero failed/skipped |
| Curated bilingual/VI corpus (explicit expected classification) | 86/86 PASS; 0 false claim/suggestion for non-evidence inputs |
| 4-seat paired mixed policy | 600/600 finished, 600 natural convergence, 0 illegal actions, 0 fallbacks, 29,400 private-view checks |
| 4-seat AI 3.0 self-play | 300/300 finished, 300 natural convergence, 0 illegal actions, 0 fallbacks, 14,700 private-view checks |
| In-process human/bot rooms, 3–10 seats | 86/86 finished on each of two sweeps; second sweep 86 directed unknown clarifications, 86 typed replies, 86 fresh addressed role replies; 18,873 private-view checks; 404 legal human actions |
| High-load room batches | FAIL target 250ms in larger concurrency; see below |
| Actual human play, browser/socket transport, full build, Render live, Production | NOT_RUN / NOT_DEPLOYED |

The 86-message corpus is curated, not representative statistical real-human language accuracy. No fabricated knowledge or real-world actions used. Privacy checks cover known forbidden projection fields and sealed ballots, not exhaustive security penetration testing.

## 600 paired matches, 4 seats (2 AI 1.9.1 + 2 AI 3.0)

100 pairs per approved four-seat deck, identical deal seed per pair and opposite policy assignments; both use adaptive discussion, shared semantic convergence, same personality assignment and night policy, 96 requested samples. Win is per seat, multiple winners and no-winner matches are legal. No statistical significance claim.

| Pool | Matches | AI 1.9.1 wins / 400 | AI 3.0 wins / 400 | Natural convergence |
|---|---:|---:|---:|---:|
| Classic | 200 | 180 (45.00%) | 190 (47.50%) | 200 |
| More Bluffing | 200 | 154 (38.50%) | 158 (39.50%) | 200 |
| Solo-Wolf | 200 | 131 (32.75%) | 143 (35.75%) | 200 |
| Total | 600 | 465/1200 (38.75%) | 491/1200 (40.92%) | 600 |

| Metric | AI 1.9.1 | AI 3.0 |
|---|---:|---:|
| Own final role predicted correctly | 808/1200 (67.33%) | 809/1200 (67.42%) |
| Own final faction predicted correctly | 924/1200 (77.00%) | 927/1200 (77.25%) |
| Wolf Brier score (lower better) | 0.14794 | 0.14494 |
| Questions / answers | 1521 / 1210 | 1299 / 1038 |
| Public claims / false role claims | 1187 / 303 | 1038 / 342 |
| False claims publicly contradicted | 40/303 (13.20%) | 45/342 (13.16%) |
| Holds (defer rather than assert) | 17 | 208 |
| Fallback | 0 | 0 |

Mean 6.36 debate rounds (min 5, max 11); 869 repeated events suppressed; zero safety-cap exits. AI 3.0 won more seats in 202 matches, AI 1.9.1 in 182, equal in 216. Win-rate difference +2.17 percentage points in this sample. Policy is not proven stronger across all strategies, and significantly more holds and fewer disclosed claims are tradeoffs to evaluate in human testing.

## 300 self-play matches

100 per approved four-seat deck, current candidate modules used (older script hardcodes AI 1.9.1 label; code under test is AI 3.0). 1,200 ballots, 964 night actions, 14,700 private-view checks, 0 illegal actions/fallbacks, 817 duplicate events suppressed, 6.16 mean debate rounds, 0 safety-cap exits. Village winners appeared in 114 matches, wolf winners in 117, Tanner winners in 32; three matches had multiple winning factions and 40 had no winners. These outcome categories overlap where appropriate, not a ranking of factions.

## Human-like room simulation and resource gate

Two runs of 86 rooms each (random room/deal seeds). 5 rooms for each seat count 3–10, plus 1/5/10/20 simultaneous four-seat rooms and 10 simultaneous ten-seat rooms. One or two scripted humans, remaining native bots. Tests cover real engine night actions; phase/narration completion; explicit role questions; unknown questions; partial Seer + short reply; rejected stale match; untrusted message cannot mutate game; human controls discussion ready; legal voting; rematch clears dialogue. Every room completed.

Second run (stronger assertion that a fresh addressed reply occurs **after** the question): peak process RSS **170 MiB**, CPU usage 41.22 seconds, wall time 31.34 seconds. First run peak RSS 176.70 MiB. No measurement of other Hub games, network, OS overhead or actual Render.

| Concurrent rooms × seats | P95 all batches ms | P95 discussion/vote batches ms | Max batch ms | Batches >250 ms |
|---|---:|---:|---:|---:|
| 1 × 4 | 0.35 | 4.02 | 14.17 | 0 |
| 5 × 4 | 2.29 | 34.79 | 95.92 | 0 |
| 10 × 4 | 5.14 | 74.05 | 284.55 | 1 |
| 20 × 4 | 16.17 | 293.83 | 423.17 | 2 |
| 10 × 10 | 299.95 | 733.28 | 1851.43 | 15 |

First run 10×10 reached 348.10ms P95 across all batches, max 2228.09ms. Synchronous decisions can block a shared Node event loop; especially when several rooms vote at once. No actual Render CPU/RAM suitability claim. **Next gate: bounded scheduling / off-thread inference, load shedding or room admission limits, profile on actual deployment, then restricted opt-in human beta.** Do not enable globally on a free server from these results.

## Reproduce (from root; build the engine first via normal workspace pipeline)
```sh
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs apps/server/test/the-last-moon*.test.mjs
node apps/server/experiments/the-last-moon-ai/qa/language-corpus.mjs
node apps/server/experiments/the-last-moon-ai/qa/mixed-191-30.mjs 100 /path/to/built-ai191-worktree
node apps/server/experiments/the-last-moon-ai/selfplay-ai19.mjs 100
node apps/server/experiments/the-last-moon-ai/qa/room-load.mjs
```
`mixed-191-30.mjs` requires a separately built baseline at the specified SHA. The runner was adapted to portable worktree paths after the recorded test; a 6-match smoke passed. Language corpus was re-executed at its repo path; room runner import paths adapted and syntax checked. The 86-room full run was made in the extracted workspace using identical test logic at its original path. Results are scoped to the candidate gameplay code and in-process tests, not Production.
