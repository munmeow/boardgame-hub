# Framework V5 — common room contract
2027-01-02. Six online games use the shared room lifecycle and ACK request binder.

| Game | Lifecycle | Wire |
|---|---|---|
| Abyss Relay | RoomLifecycle | Existing root events |
| Salt, Pepper, Lime | RoomLifecycle | Existing SPL events |
| Rail and Ticket | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| Mosaic | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| Gemstone Dynasty | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |
| The Last Moon | PersistentSeatRooms → RoomLifecycle | Existing namespaced events |

No database migration: retain existing snapshot payloads, codes, session keys, turn rules and disconnect/transfer timing. RoomLifecycle owns common membership, authorization, public directory, readiness, session lookup. Shared request binding centralizes envelope and socket rate limiting; SPL retains schema, error allowlist and IP limits. Game stores retain game-specific mutations, projection and persistence. This is a shared contract migration, not a rewrite to identical wire/snapshot formats or a visual redesign. Compliance has no backend exemption. New game scaffolding generates a draft manifest and five document templates. See [component contract](standards/06-shared-components.md) and [workflow](standards/07-new-game-workflow.md). QA evidence belongs to the actual release commit.

## V5.1 — Registration and release gate (2027-01-02)

Baseline `109dc6e`: Framework Compliance, Astral Dominion Demo and The Last Moon Engine workflows completed successfully. V5.1 makes the existing scaffold manifest enforceable for new registry entries in CI. Draft engines may remain unpublished. Before registering, complete the five root-level project documents, set the manifest status to integrated, declare actual Local/Online/AI scope, and keep routes consistent. PRs targeting main and pushes on main require explicit releaseApproved=true. This is an approval record, not cryptographic authorization or proof of QA.

The public directory provider table must cover exactly the registered online games; use one quoted game ID per line. Existing six games retain their historical manifest/document layouts and wire contracts. Their registry tests preserve per-game code lengths without requiring a fixed total count. Existing server fixtures remain explicit; add game-specific fixtures for new providers. New unit tests are included in the fast gate. Manual QA and deployment evidence for V5.1 are pending; no game, live database or protocol changes.
