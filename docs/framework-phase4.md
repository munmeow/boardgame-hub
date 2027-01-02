# Phase 4 · Room lifecycle

> Historical migration checkpoint. For current ownership and integration requirements see [Framework V5](framework-v5.md) and [feature ownership audit](framework-feature-audit.md). The descriptions below reflect the original phase, not current deployment.

Rail and Mosaic share the same seat lifecycle and Socket.IO layer. Game-specific action validation, private state, scoring, invite codes, event names and match/revision rules stay in their game modules. The shared clock is injectable; the 60-second grace period is exact, not rounded.

All three existing SQLite tables retain their names and JSON layouts. Abyss now uses the common snapshot adapter and injectable room clock; its own AFK policy stays separate. Salt, Pepper, Lime shares clock and input primitives but retains its shorter, in-memory lobby and challenge policy. No database migration is required.

Regression cases cover open legacy snapshots, restart/resume without reusing a dead socket, replacement with one current seat, host transfer at 59,999/60,000 ms, privacy, Rail simultaneous ticket decisions, and existing scoring. The old Abyss restart fixture no longer calls the reaction event intentionally removed in commit `2adddf9`; restart, state, and seat assertions are retained.
