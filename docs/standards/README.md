# Boardgame Hub — Design Handbook v1.1
Ngày cập nhật: 2026-12-31. Đây là quy chuẩn tham khảo cho game mới và thay đổi hệ thống; không phải chứng nhận mọi game cũ đã tuân thủ. Không tự thay đổi luật hoặc giao diện game đã phát hành để khớp tài liệu.
## Thứ tự đọc
1. [Sản phẩm và UX](01-product-ux.md)
2. [Design System và song ngữ](02-design-system.md)
3. [Game Design và Engine](03-game-engine.md)
4. [Kiến trúc và Multiplayer](04-architecture-online.md)
5. [QA và phát hành](05-qa-release.md)
6. [Mẫu GDD](../templates/game-design-document.md), [How to Play](../templates/how-to-play.md), [Test & Release](../templates/test-release.md), [Development Progress](../templates/development-progress.md)
7. [Playbook triển khai](../new-game-playbook.md), [Framework Developer](../framework-developer.md).
8. [Shared Match Presentation](../shared-match-presentation.md) — các component và hook dùng chung cho bàn chơi.
## Áp dụng
MUST = bắt buộc trong phạm vi tính năng; SHOULD = mặc định, có thể ngoại lệ nếu ghi lý do; MAY = tùy chọn. Mỗi game mới phải ghi GDD, phạm vi Local/Online/AI, các ngoại lệ, tiến độ code/deploy/QA riêng biệt và bằng chứng nghiệm thu. Dùng Playbook v2 để xác định tài liệu bắt buộc, gate và cách đóng scope/chuyển bảo trì; không tạo Local cho game Online-only. Khi tài liệu mâu thuẫn với luật đã duyệt, dừng và làm rõ; không tự sửa engine. Cập nhật handbook cùng PR khi thay đổi chuẩn chung.
## Baseline
Framework V2, npm workspaces, React/TypeScript/Vite, Node/Express/Socket.IO, SQLite cho phòng có persistence; Vercel frontend và Render backend. Năm game: Abyss Relay, Rail and Ticket, Mosaic, Salt, Pepper, Lime, Gemstone Dynasty. Gemstone có cấu trúc legacy astral-dominion; không sao chép cho game mới. Các thông số UI trong handbook là chuẩn thiết kế mới, chưa phải audit CSS hiện hành.
