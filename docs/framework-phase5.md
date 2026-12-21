# Phase 5 · Match connection and dispatch

Rail and Mosaic share the connection/session state machine and the local/online action dispatcher. Local games reduce moves locally; online games wait for authoritative updates. The controller scopes requests to the current connection and room, handles replacement, ignores stale acknowledgments/snapshots, and resumes after an ambiguous timeout without retrying a mutation. Room listings cannot overwrite a current session.

Abyss and Salt, Pepper, Lime use the same connection-epoch guard but retain their established protocol, lobby and game-specific timers. Existing saved session keys and private invite links remain compatible.
