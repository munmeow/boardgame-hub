# Boardgame Hub — Design Handbook v2.0
Ngày cập nhật: 2027-01-02. Đây là quy chuẩn tham khảo cho game mới và thay đổi hệ thống; không phải chứng nhận mọi game cũ đã tuân thủ. Không tự thay đổi luật hoặc giao diện game đã phát hành để khớp tài liệu.
## Thứ tự đọc
1. [Sản phẩm và UX](01-product-ux.md)
2. [Design System và song ngữ](02-design-system.md)
3. [Game Design và Engine](03-game-engine.md)
4. [Kiến trúc và Multiplayer](04-architecture-online.md)
5. [QA và phát hành](05-qa-release.md)
6. [Mẫu GDD](../templates/game-design-document.md), [How to Play](../templates/how-to-play.md), [Test & Release](../templates/test-release.md), [Development Progress](../templates/development-progress.md)
7. [Playbook triển khai](../new-game-playbook.md), [Framework Developer](../framework-developer.md).
8. [Shared Match Presentation](../shared-match-presentation.md) — các component và hook dùng chung cho bàn chơi.
9. [Đặc tả components chung](06-shared-components.md) (V5).
10. [Quy trình game mới](07-new-game-workflow.md) (V5).
## Áp dụng
MUST = bắt buộc trong phạm vi tính năng; SHOULD = mặc định, có thể ngoại lệ nếu ghi lý do; MAY = tùy chọn. Mỗi game mới phải ghi GDD, phạm vi Local/Online/AI, các ngoại lệ, tiến độ code/deploy/QA riêng biệt và bằng chứng nghiệm thu. Dùng Playbook v3 để xác định tài liệu bắt buộc, gate và cách đóng scope/chuyển bảo trì; không tạo Local cho game Online-only. Khi tài liệu mâu thuẫn với luật đã duyệt, dừng và làm rõ; không tự sửa engine. Cập nhật handbook cùng PR khi thay đổi chuẩn chung.
## Baseline
Framework V5, npm workspaces, React/TypeScript/Vite, Node/Express/Socket.IO, SQLite cho phòng có persistence; Vercel frontend và Render backend. Sáu game: Abyss Relay, Rail and Ticket, Mosaic, Salt, Pepper, Lime, Gemstone Dynasty, The Last Moon. Gemstone có cấu trúc legacy astral-dominion; không sao chép cho game mới. Các thông số UI trong handbook là chuẩn thiết kế mới, chưa phải audit CSS hiện hành.


## Framework V3 — shared infrastructure (V3.4–V3.8)

- Online registration: `onlineConfig` in `packages/game-core/src/registry.ts` is the source of truth for protocol, storage key, room-code length, server selection and directory decoration. Keep existing keys/routes stable; register the public directory provider explicitly. Hub tool visibility is not equivalent to online availability.
- Shared client: use `RoomEntry`, `WaitingRoom`, `LobbyReadyLeave`, `LobbyStartButton`, `useRoomConnection`, `ConnectionStatus`, `CommonDialog`, and semantic CSS in `ui/design-tokens.css`. Preserve game-specific visual themes through local overrides.
- Shared server: new games MUST use `PersistentSeatRooms` and `registerSeatSocket`. `room-lifecycle-policy.mjs` centralizes member lookup, host authorization, public lobby filtering and connected host candidates. Abyss/SPL now inherit RoomLifecycle and use the common request binder; their existing wire, persisted formats and reconnect/host transfer timing remain unchanged. Do not create new legacy adapters.
- Scaffold generates `packages/<game-id>/FRAMEWORK-INTEGRATION.md` as an opt-in checklist; it does not publish a game. Every online game must pass `scripts/qa/framework-compliance.mjs`; update the manifest and document any approved exception.

## AI Agent UI/UX
Áp dụng [AGENTS.md](../../AGENTS.md) cho mọi thay đổi UI: phân vai UI/UX Pro Max, Impeccable, Emil Kowalski và Vercel Web Design Guidelines; chuẩn dự án ưu tiên hơn skill bên ngoài.
