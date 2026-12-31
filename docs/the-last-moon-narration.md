# The Last Moon – Bản ghi quản trò Online

26 bản MP3 do chủ dự án cung cấp, đặt tại `apps/web/public/games/the-last-moon/voice/vi/`. Mã vai trò minion dùng file kephanboi, mason dùng hoikin.

Server chọn ngẫu nhiên một trong năm lời mở đầu và một trong năm lời bình minh cho mỗi trận. Luồng công khai: intro → (wake → action 15 giây → sleep) cho từng vai nằm trong bộ bài → dawn. Ván chuyển sang thảo luận tại bình minh 06:00, nhưng chỉ có thể xác nhận thảo luận sau lời kết. Các vai vẫn có thời lượng như nhau bất kể ai sở hữu bài. Thời gian phát lời dẫn được tính riêng. Đồng hồ chỉ đếm hành động; lời mở đầu và lời gọi không trừ số giây của người chơi.

Server đóng vai trò điều phối, mọi client nhận cùng stage, clip và thời gian còn lại. Khi dừng vì mất kết nối, giọng đọc dừng; khi tiếp tục, client tìm tới vị trí theo thời gian còn lại. Trình duyệt có thể yêu cầu người dùng bật âm thanh qua một thao tác trực tiếp. Tiếng Anh và Local vẫn sử dụng cơ chế cũ. Không đưa key của dịch vụ TTS vào game.

Khi thay file, cập nhật voiceLengths trong apps/server/src/the-last-moon-narration.mjs theo độ dài bản MP3 và khoảng đệm 250 ms. Không đổi thứ tự vai hoặc điều kiện thắng.
