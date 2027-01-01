# The Last Moon — AI 3.2 memory and resource lifecycle (2027-01-01)

## Implementation
- Reuse per-call scratch buffers for shuffled candidate pools, imagined cards, legal ballot evaluation, risk/pressure and weighted choice. Keep the authoritative engine resolver and the exact sample counts from 3.1. Fresh original/observation/action arrays still isolate individual hypotheses passed to vote models.
- Trusted synchronous discussion/planning reads existing public-claim and history collections instead of deep-cloning all objects each tick. Public getters and emitted events retain defensive clones. No actual hidden opponent role or ballot enters the forecast.
- Schedule only due discussions or pending native bot votes. Settled rooms waiting for humans, paced messages and active response windows no longer consume an AI slot. Humans retain control of readiness and their ballot.
- At discussion completion release cached agent beliefs, dialogue history, clarification queues and dedup data. Retain only public claims/suggestions, seat RNG/profile and night memory needed for voting. At game completion release all dialogue state, bot night memory and hidden chat; the public engine result remains available. Explicit room deletion and store shutdown also release AI references. No new room admission limit, forced GC in production, game-rule, Local or other game changes.

## Room load (random deals, 250ms virtual step)
Same 86-room scenario as AI 3.1, 3–10 seats, groups up to 20×4 and 10×10, one or two scripted humans. Both runs completed all rooms, 86 targeted unknown clarifications, 86 typed context replies and 86 fresh directed replies each. Second run additionally asserts all 86 completed rooms have released AI and chat before rematch. Timings are local in-process, not paired deals; no full Hub, Internet or actual player test.

| Metric | AI 3.1 | AI 3.2 run 1 | AI 3.2 run 2 (final cleanup assertions) |
|---|---:|---:|---:|
| Completed rooms | 86 | 86 | 86 |
| Peak RSS MiB | 234.67 | 168.50 | 176.83 |
| CPU seconds | 23.26 | 19.00 | 23.08 |
| Wall seconds | 14.23 | 10.85 | 12.64 |
| Max batch across all groups ms | 152.34 | 115.96 | 104.09 |
| All batches >250ms | 0 | 0 | 0 |
| 20×4 discussion/vote p95 ms | 17.32 | 20.12 | 16.93 |
| 10×10 discussion/vote p95 ms | 27.45 | 38.73 | 29.59 |
| 10×10 max batch ms | 152.34 | 96.26 | 58.98 |
| 10×10 group final heap used MiB | 101.42 | 40.71 | 21.84 |

RSS reduction 24.6–28.2% relative to the recorded 3.1 250ms sweep; all batch maxima stayed under 250ms. The 3.2 discussion/vote p95 is not uniformly better in all groups, and random deals/GC affect RSS and CPU. No claim of production performance or a proven absence of memory leaks.

## Deterministic forecast workload
Node 24.24.0, 96 legal seeded games (12 per size 3–10), 624 complete forecast results per version using same samples and seeds; legal ballots and zero fallbacks. SHA-256 result digest identical: `91f4e79e621c9b98167ac261128fd96df8b71ab2754c4d191ec6cbb22634f0ad`. Exact match in these fixtures, not proof of strategic quality or every possible case.

| Metric | AI 3.1 | AI 3.2 |
|---|---:|---:|
| Forecasts | 624 | 624 |
| Peak process RSS MiB | 157.80 | 141.02 |
| Observed heap MiB between games (not true high-water mark) | 42.57 | 39.49 |
| CPU seconds | 13.06 | 10.39 |
| Heap after workload/final diagnostic GC MiB | 8.15 | 8.18 |

Separate processes, only explicit GC after timed workload. Timing descriptive; other local work may affect wall timing. No forced GC in server runtime. 85/85 focused tests and 86/86 curated language classifications pass. No gameplay sample-count changes.

## Reproduce
Build engine via workspace pipeline.
```sh
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs apps/server/test/the-last-moon*.test.mjs
node apps/server/experiments/the-last-moon-ai/qa/language-corpus.mjs
node apps/server/experiments/the-last-moon-ai/qa/room-load.mjs
node --expose-gc apps/server/experiments/the-last-moon-ai/qa/memory-profile.mjs 12
```
Copy memory-profile.mjs to identical relative path in separately built AI 3.1 checkout `f6879d9` to repeat deterministic comparison. Run in separate processes. Keep AI feature gate disabled by default: actual Render RAM/CPU headroom and concurrent sockets, browser, real human beta and larger-table strategy validation remain NOT_RUN. Local resource improvement gate PASS, Production readiness NOT ESTABLISHED.
