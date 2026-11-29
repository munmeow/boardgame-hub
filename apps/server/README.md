# Online rooms

Run `npm run dev -w @boardgame-hub/server` from the workspace root. The browser uses port 3001 by default. Configure `PORT` and `WEB_ORIGINS` for deployment.

Room state is committed to SQLite before the server acknowledges a mutation. The default file is `apps/server/data/rooms.sqlite`. Set `ROOM_DB_PATH` to a database file on a persistent disk for deployment. Run one server process per database. The database contains private match state and session tokens, so keep the data directory private.

Reloading a tab restores its seat using the token in session storage. If the server restarts, clients reconnect to the same room with the last committed gameplay state. Network connections and unfinished animations are reset. Empty lobbies expire after 30 minutes and empty rooms with matches expire after seven days.

Online players have 45 seconds per turn, with animation time added back. Set `TURN_MS` to a positive duration in milliseconds to adjust it. When time expires, a bot finishes the turn. The player can act again on their next turn. The timer pauses when everyone disconnects. Public rooms appear in the lobby browser while they have a connected player and an open seat. Private rooms still use invite codes.

Run `npm run test -w @boardgame-hub/server` to exercise the room logic and the restart/reconnect flow.
