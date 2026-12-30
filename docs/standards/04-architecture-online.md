# 04 — Architecture & Multiplayer
## Monorepo
packages/game-core: contract/registry/RNG; packages/game-adapters: bridge; packages/<game-id>: engine/data/test; apps/web/src/app/games/<game-id>: UI/theme; apps/web/src/app/online: room/connection/dispatch; ui và experience: primitives/results/timeline/audio/history; apps/server/src: room adapters/lifecycle/socket namespace. Legacy Gemstone astral-dominion là ngoại lệ.
Khởi tạo nhánh feature/preview, Node 24 (min 22.13), npm ci, node scripts/scaffold-game.mjs <game-id> "<Name>", npm install, commit lockfile. Scaffold không tự đăng ký route/online. Registry, App.tsx, adapter, server index và build scripts cần tích hợp rõ; ID kebab-case ổn định.
## Online
Server authoritative. Client gửi intent; server xác thực membership/session, actor, match ID, revision, phase, payload, rate limit; áp dụng atomic khi cần; trả ack và projection riêng. Không tin điểm/tài nguyên/random client. Không broadcast bí mật. Reject stale/off-turn; không retry mù; chống áp dụng trùng.
Reuse RoomEntry, WaitingRoom, useRoomConnection, roomConnection, dispatchMatchAction, PersistentSeatRooms, registerSeatSocket khi phù hợp. Namespace riêng. Create/join → ready → start → playing → finished → rematch/leave/expiry. GDD định nghĩa min/max, host transfer, grace, takeover, TTL, timeout, forfeit; không mặc định bot.
Reconnect/reload khôi phục ghế và snapshot đúng revision; session replacement rõ; persistence SQLite nếu cần, migration tương thích và DB riêng môi trường. Lịch sử chỉ lưu field hiển thị, version key, dedupe match ID, không xóa dữ liệu cũ.
## Config
VITE_GAME_SERVER_URL, VITE_GEMSTONE_SERVER_URL (legacy độc lập), WEB_ORIGINS, ROOM_DB_PATH, PORT. VITE là public; không secret. CORS origin chính xác, không wildcard để chữa lỗi. Preview không dùng phòng/DB Production.
