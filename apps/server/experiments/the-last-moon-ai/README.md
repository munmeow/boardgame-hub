# The Last Moon AI 1.2 — offline experiment

Base engine commit: 70ae2d8c0419179bd0e08668aee4a64249fdfd75. This prototype is intentionally not imported by the Online room server and does not change Local or existing takeover policy.

`reasoning.mjs` consumes a seat projection, the seat's own previously submitted night action, a seeded random source, and optional **public structured claims**. Private observations constrain hypotheses; claims only reweight them. No true final positions, private observations of other actual seats, actual future votes or full match state are supplied to this policy. Hypotheses simulate the allowed switch actions and likely opposing votes using the existing basic policy. `claims.mjs` validates speaker/role/target, deduplicates statements, discounts contested roles and conflicting observations at the same stage, and discards inconsistent statements from one speaker. It never treats unsupported public statements as hard facts.

## Reproduce (Node 24)

From repository root:
```sh
npm ci
npm run build -w @boardgame-hub/game-core
npm run build -w @boardgame-hub/the-last-moon
node --test apps/server/experiments/the-last-moon-ai/claims.test.mjs
node apps/server/experiments/the-last-moon-ai/sim.mjs 300
```

6/6 focused tests passed. In this environment the TypeScript engine at the base commit was executed with Node 24 type stripping, not a complete workspace build. The commands above use the normal TypeScript build.

## Paired simulation

Six configured decks, 300 seed/deck combinations = 1,800 identical starting/night outcomes. Each is replayed under five policies, substituting just one rotating seat while other seats use basic voting. The simulator generates structured public statements from other seats' own projections; the nominal false-claim rates are 0%, 30% and 65%. False claims select a different existing original role and omit action details. Same seed and 128 hypotheses for each reasoning variant; claim weights change the posterior. No real chat, natural-language parser, active social deception, network or live rooms.

| Variant | Wins / 1800 | Win rate | Own role correct | Own team correct | Wolf Brier score (lower is better) |
|---|---:|---:|---:|---:|---:|
| Current basic | 714 | 39.67% | 54.39% (original-role proxy) | 71.83% (original-role proxy) | — |
| AI 1.1 no claims | 706 | 39.22% | 64.06% | 75.17% | 0.1643 |
| AI 1.2 truthful | 844 | 46.89% | 73.72% | 81.11% | 0.0979 |
| AI 1.2 30% false | 792 | 44.00% | 69.22% | 78.11% | 0.1248 |
| AI 1.2 65% false | 749 | 41.61% | 64.83% | 75.44% | 0.1512 |

All 9,000 replays finished legally. 921,600 accepted hypotheses; zero fallbacks. The raw recorded output is `results.log`. Effective sample sizes are lower after reweighting; further testing should improve sampling and cover collusive/adaptive lies, withheld information, human chat and time budgets. Solo-Wolf remains a weak spot: in the 30% false condition AI 1.2 wins 42.33% compared with basic 45.67%. Do not infer universal balance or skill against human players from this synthetic environment. Next gate: design AI 1.3 intentional claims, richer lie scenarios and an isolated playtest mode before considering integration.

## AI 1.3 — intentional discussion (implementation only)

Added `discussion.mjs` and `discussion-rounds.mjs`. Each agent belongs to one authenticated seat and one match. The policy estimates its final team from its own projection and previous night action, plus voluntary public structured claims:

- Village: share factual starting role and available night evidence.
- Wolf: pick an available cover role, avoid accusing suspected allies, and optionally create a limited false Seer claim.
- Minion: when likely a Minion with probable other wolves, draw suspicion away from them.
- Tanner: choose a contested cover to attract attention.
- Uncertain: disclose a starting role without pretending to know the final role.

One original-role claim and at most two questions per seat per match. Duplicate rounds, unrelated matches and non-discussion phases are ignored. The coordinator maintains public claims separately from private views and votes; no actual hidden state is provided. Claim text is rendered in Vietnamese/English. The coordinator is for an offline prototype, not linked to real Online room chat; a future server adapter must authenticate claim speakers and isolate each match. Natural-language understanding is not implemented.

The belief-only API avoids selecting a vote during discussion. Existing voting code remains available. Thresholds and cover heuristics are provisional. Regression scenarios and the coordinator are written but deliberately **not executed** at the owner's request. No build, benchmark, or deployment verification was performed for AI 1.3.

For later acceptance:
```sh
npm run build -w @boardgame-hub/game-core
npm run build -w @boardgame-hub/the-last-moon
node --test apps/server/experiments/the-last-moon-ai/*.test.mjs
```
