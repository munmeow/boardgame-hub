# 01 — Product & UX
## Nguyên tắc
Nhất quán về thao tác, khác biệt về chủ đề. Ưu tiên bàn chơi, phản hồi rõ, công bằng, dễ tiếp cận, mở rộng theo module. Không công bố mode chưa chạy; AI, tài khoản, ranking, lịch sử mạng là tùy phạm vi.
## Luồng chuẩn
Hub → Game Overview → Local Setup hoặc Room Entry → Waiting Room (Online) → Gameplay → Match Results → Rematch/Hub. How to Play truy cập từ Overview trước khi tạo trận. Link mời đi đúng game/phòng; giữ URL cũ.
## Màn hình
- Hub: cover, tên, mô tả ngắn, trạng thái mode; card nhất quán.
- Overview: giới thiệu, số người/thời lượng nếu đã xác định, How to Play, nút mode khả dụng.
- Setup: tên, số người, tùy chọn hợp lệ; báo lỗi tại trường; không hiện bot nếu chưa hỗ trợ.
- Lobby: mã phòng, copy link, danh sách ghế, ready, host/start, trạng thái mạng.
- Gameplay: lượt/phase, người chơi, bàn chơi, tài nguyên, hành động chính, phản hồi lỗi; phân biệt chọn tạm và xác nhận. Hành động bất hợp lệ không thay đổi state.
- Results: điểm, thứ hạng, đồng hạng theo GDD, chơi lại/rời phòng.
## Responsive
Desktop ưu tiên bàn giữa, panel hai bên nếu phù hợp; mobile dùng player strip, bàn chính, action bar không che nội dung. Test 390/1440px bắt buộc; nên kiểm tra 320/430/768/1280/1920px. Không dựa vào hover, tránh cuộn ngang toàn trang; bàn lớn có vùng pan riêng. Tôn trọng safe area, keyboard, focus và reduced motion.
## Trạng thái
Mọi thao tác có idle, hover/focus, selected, disabled, pending, success/error phù hợp. Không gửi trùng khi pending. Mất mạng hiển thị reconnect; không giả lập kết quả online. Xác nhận thao tác phá hủy; local có thông tin bí mật cần màn chuyển người chơi.
