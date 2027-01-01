# The Last Moon — AI 3.1 performance stabilization (2027-01-01)

## Changes
- Per-vote forecast memoization for reviewed public claims by synthetic view, seat and original role. No real opponents' private data, cross-match cache, changed RNG order or changed small-table sample budget.
- Online sampling: 3–4 seats 96, 5–6 64, 7–8 48, 9–10 32. Adaptive internal sampling logic unchanged; larger-table predictive quality needs separate validation.
- Round-robin scheduling on existing 250 ms timer, soft 80 ms budget and at most four admitted rooms per sweep. One expensive discussion step or advanced ballot per room per sweep. Cheap maintenance and basic actions still visit all rooms. Human socket actions, publication and reconnection cannot bypass the expensive-work gate. Night actions, deadlines and human readiness are unchanged.
- Cooperative scheduling is not a hard real-time guarantee: synchronous jobs cannot be preempted. More rooms can mean longer bot response latency.

## Evidence
Node 24.24.0, in-process extracted workspace, isolated Last Moon engine/room tests only. 83/83 focused regressions, 86/86 language corpus, 100/100 identical complete fixed-seed four-seat vote forecasts versus pre-cache code (same seed and samples, one fixed scenario). Two separate 86-room runs with scripted humans and native bots each completed; 86 targeted unknown clarifications, 86 fresh role replies and 86 typed context responses per run; no asserted privacy or legal-action failures. The revised load harness calls the same room sweep used by the server timer, awaits scheduled bot votes, and allows paced responses. Deals are random, not paired; wall/CPU/RSS are descriptive rather than guarantees.

| Metric | AI 3.0 (1100ms virtual step) | AI 3.1 (1100ms) | AI 3.1 (250ms) |
|---|---:|---:|---:|
| Rooms completed | 86 | 86 | 86 |
| CPU seconds | 41.22 | 25.02 | 23.26 |
| Wall seconds | 31.34 | 13.76 | 14.23 |
| Peak RSS MiB | 170.0 | 239.6 | 234.7 |
| All batches >250ms | 35 | 0 | 0 |
| 20×4 discussion/vote p95 ms | 293.83 | 34.82 | 17.32 |
| 20×4 max ms | 423.17 | 61.36 | 61.94 |
| 10×10 discussion/vote p95 ms | 733.28 | 72.11 | 27.45 |
| 10×10 max ms | 1851.43 | 128.41 | 152.34 |

Local performance gate passed in these sweeps; CPU down 39.3% in comparable virtual cadence but RSS up 40.9%. Do not interpret increased RSS as a proven leak or production safety. V8/process peak and allocation/GC behavior require actual server measurement, as does latency under genuine concurrent sockets; no memory headroom claim. Actual Render, browser, network, wider Hub, human acceptance and larger-table strategic-quality benchmarks NOT_RUN. Keep LAST_MOON_AI2 disabled by default and experiment unmerged. No Local, engine rules or Production deployment changes.

## Reproduce
Build engine through normal workspace pipeline first.
```sh
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs apps/server/test/the-last-moon*.test.mjs
node apps/server/experiments/the-last-moon-ai/qa/language-corpus.mjs
node apps/server/experiments/the-last-moon-ai/qa/room-load.mjs
LAST_MOON_QA_STEP_MS=1100 node apps/server/experiments/the-last-moon-ai/qa/room-load.mjs
```
