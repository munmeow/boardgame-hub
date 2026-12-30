# Gemstone Dynasty — AI decision design

The four difficulties use the same legal engine as human players. Only the acting player's own reserves, visible cards, public opponents' holdings, nobles and public deck counts may be evaluated. Hidden deck order and other players' reserved identities are not used.

| Capability | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Legal actions, token cap, gold, target affordability | Yes | Yes | Yes | Yes |
| Engine investment and final round scoring | Basic | Yes | Yes | Yes |
| Noble progress as a valuation feature | No | Yes | Yes | Yes |
| Scarcity and public card denial | No | No | Yes | Yes |
| Search depth (own actions) | 1 | 1 | 2 | Up to 3 |
| Search width (top root candidates) | 1 | 1 | 3 | 4 |
| Predicted opponent purchases | No | No | No | Yes |

The planning model trades off VP, permanent discounts, acquisition distance, gem scarcity, reusable gold, hand quality and noble progress. It searches a bounded subset of actions; it never substitutes simulated approximations for the authoritative rules. Future unknown cards are not fabricated or read. The opponent model forecasts a likely public purchase without assuming an unknown replacement. The model is heuristic rather than a guaranteed optimal solver.

Online decisions run in the shared worker pool and honor the room revision, match and seat ownership checks. The Normal takeover after 60 seconds uses exactly the same Normal policy. Local bots use the same function. Fixed candidate widths and a bounded depth limit work; the worker pool applies its existing deadline.

## Reproducible self-play

From repository root:
```sh
npm run build:gemstone -w @boardgame-hub/server
node scripts/qa/gemstone-ai-benchmark.mjs 100
```

The benchmark rotates each level through each seat equally, uses seeded deck and independent per-bot randomness, checks token/card/noble conservation, hand limits, legal actions and equal final-round turns. A run fails on an illegal state or timeout. Tied first places are split for win credit.

Possible future improvements include hidden-information sampling from the unseen catalog, Monte Carlo tree search, richer opponent modeling, learned self-play weights, Elo tournaments, and explicit repetition avoidance. None is claimed as implemented here.
