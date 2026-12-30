# 02 — Design System & Localization
## Typography
Chuẩn đề xuất Be Vietnam Pro, fallback system-ui, sans-serif; kiểm tra license và tải font trước khi áp dụng. Font trang trí chỉ cho artwork. Hub 36–48/700; game 28–36/700; screen 24/600; section 18–20/600; body 14–16/400; button 14/600; caption 12/400; score 24–32/700, tabular nums. Giảm cỡ heading trên mobile khi cần.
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
## Motion & Audio
Hover 120–150ms, press 100ms, modal 200–250ms, chọn 150–200ms, thẻ 250–400ms, lượt 200–300ms (tham chiếu). Timeline có cancel/skip idempotent; không quyết định luật. Tôn trọng reduced motion, mute, gesture unlock; hủy timer khi unmount/reconnect.
## VI/EN
Dùng translation key chung và namespace theo game; giữ kiến trúc i18n hiện có nếu phù hợp. Cả hai locale đủ key, lỗi dịch theo mã, số theo locale; không dịch ID/tên người chơi. Lưu lựa chọn ngôn ngữ, fallback EN, không reset trận khi đổi. Không dùng text dịch làm điều kiện engine. Test nội dung dài, dấu tiếng Việt, How to Play, lỗi, lobby, kết quả. Không hardcode text mới ngoài dữ liệu tên riêng.
