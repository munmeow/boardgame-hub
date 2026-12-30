# Online reliability — phase 1A

## Existing and updated capabilities
- Abyss Relay already has member-scoped room synchronization and SQLite room recovery.
- Rail, Mosaic, and Gemstone use the shared seat transport and client controller. They now reconcile missed broadcasts every five seconds, requesting the current match/revision; unchanged snapshots have a small acknowledgement. Out-of-order replies never override a newer snapshot. A stale rejected action requests a fresh snapshot, rather than replaying the action. A repeated seat resume on the same socket is idempotent. Membership is verified before a private view is returned.
- Salt Pepper Lime now saves its authoritative room, session tokens, match state, and statistics to the shared SQLite database. On restart it discards old animation metadata, resets runtime socket IDs, and recalculates deadlines; the saved game/turn stays unchanged. The client does not restore input access until a resume is acknowledged, retries failed handshakes, and repairs missed broadcasts through a member-only sync event.
- The existing rules, AI policies, room codes, invite links, public/private visibility, match/rematch rules, and disconnected-seat grace periods are unchanged. SPL now retains empty lobbies for up to one hour and started matches for seven days (as in the shared seat games).

## Recovery limitations
The server uses ROOM_DB_PATH (or its local default). SQLite recovers only if its underlying file survives the restart. The current free Render service does not guarantee disk persistence across replacements/redeploys. A persistent volume or external database is required before claiming durable production recovery. No paid plan or database changes are included here.

## Regression checks
- `node --test apps/server/test/seat-sync.test.mjs`
- `node --test apps/server/test/room-lifecycle.test.mjs` (build workspace engine packages first)
- `npm exec -w web -- vitest run src/app/online/roomConnection.test.ts`
- `bash scripts/qa/framework-gate.sh fast`

Next: durable production storage, configurable turn limits for games without them, and spectator views with explicit hidden-information boundaries. The latter two are intentionally not included in phase 1A.
