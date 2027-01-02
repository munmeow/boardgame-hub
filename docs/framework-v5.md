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
