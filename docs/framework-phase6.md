# Phase 6 · Bounded bot work

All four online games use a shared worker pool with two workers and a bounded queue. Job acceptance and completion check the current match, revision and acting seat. Disconnect/replacement, turn progression, expiry, and rematch therefore cannot apply a late decision from the old context.

The game engines still own difficulty and decisions. The existing staggered bot delays, legal-action fallback and retry behavior live with the relevant game. SPL still allows a connected player's expired challenge by the original policy without asking a bot. Workers do not serve game state directly to clients.

The seed harness preserves the Rail and Mosaic league corpora and verifies in-game invariants separately from timing checks. Tests also cover a full queue, worker timeout/exit, skipping stale jobs, and actual socket play for the four online games.
