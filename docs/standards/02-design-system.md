# 02 — Design System & Localization
## Typography
Font chuẩn: **Inter**, tự lưu tệp WOFF2 trong `apps/web/src/app/fonts/` (SIL OFL 1.1, giấy phép `OFL.txt`). Font được khai báo tập trung tại `apps/web/src/app/ui/typography.css` và nạp một lần từ `main.tsx`. Mọi game, lobby, hướng dẫn, thẻ có chữ và UI dùng `var(--bgh-font-sans)` hoặc `inherit`; không tự chọn Georgia/Arial/system-ui riêng. Font fallback chỉ dành cho ký tự không có trong Inter. Hai độ đậm thật 400 và 700, có italic tương ứng; các token medium/semibold/heavy ánh xạ tới các độ đậm gần nhất qua CSS font matching.

Dùng các token theo vai trò: `--bgh-type-caption` (12), `--bgh-type-label` (13), `--bgh-type-body` và `--bgh-type-control` (14), `--bgh-type-section` (18), `--bgh-type-title` (24–36), `--bgh-type-display` (32–48), `--bgh-type-score` (20–32). Dùng lớp `.bgh-type-*` tương ứng hoặc token `--bgh-text-*` (đơn vị rem) khi cần kích thước cụ thể. Điểm và số lượng dùng tabular nums. Giữ kích thước responsive theo viewport/container trên bàn chơi nhỏ; không ép tiêu đề hoặc thẻ bài về cùng một cỡ. Tách artwork/biểu tượng khỏi nội dung chữ; mono chỉ dùng cho code nếu cần.
## Tokens
Neutral: #0F172A, #1E293B, #64748B, #F8FAFC. Semantic: success #22C55E, danger #EF4444, warning #F59E0B, info #3B82F6. Đây là màu tham chiếu, không mặc định mọi cặp màu đạt contrast. Dùng CSS custom properties theo vai trò bg/surface/text/muted/border/accent/on-accent/focus; kiểm tra contrast WCAG AA (4.5:1 chữ thường, 3:1 chữ lớn). Không dùng màu làm tín hiệu duy nhất.
Spacing 4/8/12/16/24/32/48/64px; padding mobile 16, desktop 24–32; radius button 8, card 12, modal 16; touch target 44×44px. Theme game scoped, không override global tùy tiện.
## Palette tham khảo (không ép đổi game cũ)
| Game | Dark | Primary | Accent | Light |
|---|---|---|---|---|
| Abyss Relay | #082F49 | #155E75 | #22D3EE | #CFFAFE |
| Rail and Ticket | #422006 | #92400E | #D97706 | #FEF3C7 |
| Mosaic | #172554 | #2563EB | #EAB308 | #F8FAFC |
| Salt, Pepper, Lime | #292524 | #84CC16 | #FACC15 | #FAFAF9 |
| Gemstone Dynasty | #1E1B4B | #6D28D9 | #D4AF37 | #F5F3FF |
## Components
Ưu tiên shared primitives, RoomEntry, WaitingRoom, MatchResults; chuẩn hóa Button, Modal, Tooltip, Player Panel, Turn Indicator, Language Switcher, Connection Status khi cần. Button primary cho hành động chính, secondary cho phụ, danger cho phá hủy. Modal có focus trap, Escape nếu an toàn, trả focus khi đóng. Icon có label; artwork WebP khi phù hợp, alt và quyền sử dụng rõ.
### Shared Match Presentation
Các primitive opt-in cho dialog, panel người chơi, thông báo hành động, tiến độ trả tài nguyên, phân tích điểm và đo bàn chơi được mô tả tại [Shared Match Presentation](../shared-match-presentation.md). Component chung không phụ thuộc luật game; dữ liệu, trạng thái hợp lệ, điểm và nội dung bí mật đi qua adapter riêng. Giữ theme riêng, không port CSS game khác nguyên xi.
## Motion & Audio
Hover 120–150ms, press 100ms, modal 200–250ms, chọn 150–200ms, thẻ 250–400ms, lượt 200–300ms (tham chiếu). Timeline có cancel/skip idempotent; không quyết định luật. Tôn trọng reduced motion, mute, gesture unlock; hủy timer khi unmount/reconnect.
## VI/EN
Dùng translation key chung và namespace theo game; giữ kiến trúc i18n hiện có nếu phù hợp. Cả hai locale đủ key, lỗi dịch theo mã, số theo locale; không dịch ID/tên người chơi. Lưu lựa chọn ngôn ngữ, fallback EN, không reset trận khi đổi. Không dùng text dịch làm điều kiện engine. Test nội dung dài, dấu tiếng Việt, How to Play, lỗi, lobby, kết quả. Không hardcode text mới ngoài dữ liệu tên riêng.

### Trạng thái máy chủ Online (shared)
Dùng `apps/web/src/app/online/ConnectionStatus.tsx` ở sảnh, phòng chờ và trong trận của mọi game Online. Có chip kết nối thành công; banner chờ khởi động/kết nối lại/mất mạng/chưa cấu hình/phiên thay thế; thời gian chờ thực tế (không phải phần trăm tiến độ). Sau 8 giây hoặc lỗi transport hiển thị khả năng cold start, sau 45 giây báo quá thời gian dự kiến. Thử lại thủ công với cooldown 5 giây (nếu không có yêu cầu đang chạy). Banner song ngữ VI/EN theo locale hiện có, trạng thái có chữ, reduced motion và aria-live không đọc đồng hồ mỗi giây. Không đặt banner vào Local, không chặn nhập tên/mã phòng; chỉ khóa thao tác Online theo controller. Không xác nhận server ngủ hay hỏng nếu không có bằng chứng.


## Framework V3.9–V4.5: match experience baseline

- Reuse `ui/matchCopy.ts` for common EN/VI match labels. Do not translate server error codes or role identifiers on the wire; game-specific text remains in game adapters.
- Use `useControlledDialog` with native dialogs (CommonDialog, MatchInfo, MatchActivityLog, MatchInspectorDialog). Escape and intentional backdrop clicks dismiss without confirming; do not dismiss on a drag started inside. Keep game-owned styles and information projections.
- Use `canUseHostMatchAction` or `RematchControl` for online result actions. Only an identified, connected host without busy/paused/blocked state can initiate rematch. Server authorization and phase validation remain authoritative. View board remains available independently of rematch; do not compute winners or ranks in shared UI.
- Use shared settings, visual-viewport responsive sizing, reduced-motion CSS, and the common sound gesture/volume pipeline. Game-specific prerecorded voice/ambience and server-owned phase timing are not replaced. Do not play a new sound or create another audio context outside user-approved controls.
- Each online game must declare its match adapter in `docs/framework-compliance.json`. The fast regression gate checks shared host-action and turn-feedback imports as well as the previous lobby contract.
- Browser smoke: `bash scripts/qa/match-framework-browser.sh` after local build/server dependencies and Playwright Chromium installation. CI builds against loopback endpoints and starts a temporary isolated server, then checks host exemption, guests' ready, start, board visibility and native dialog close behavior across the tested routes and two viewport sizes. This is not a full manual UX audit or a test of every possible game action, match result, reconnect or mobile device.
