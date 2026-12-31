# The Last Moon — Chuẩn UI Online

## Phạm vi

Dùng OnlineLobbyFrame, RoomEntry và WaitingRoom của Boardgame Hub. Giữ theme xanh đêm và vàng, cùng font Inter của Hub. The Last Moon chỉ có phòng riêng, mã 6 ký tự; không hiển thị phòng công khai hay tùy chọn giới hạn lượt. Tên người chơi dùng hồ sơ nickname chung. Giữ điều kiện bắt đầu trận của server, bao gồm cả việc chủ phòng phải sẵn sàng.

## Phòng chờ

- Desktop: danh sách người chơi và bộ nhân vật đặt cạnh nhau. Mobile: xếp dọc, nút có mục tiêu thao tác tối thiểu 44 px.
- Hiển thị bộ mặc định hoặc bộ đã áp dụng, nhóm số lượng theo vai trò. Khi dưới 3 người, hiển thị bản xem trước và khóa chỉnh sửa.
- Chủ phòng chỉnh sửa từ bộ đang dùng, thấy số lá cần chọn và lý do bộ bài không hợp lệ. Dùng inventory và validateDeck từ engine. Chỉ gửi configure khi người dùng xác nhận áp dụng; thay đổi danh sách ghế đặt lại bản nháp; server cũng đặt lại readiness khi cấu hình thay đổi.
- Nút bắt đầu chỉ bật khi kết nối, đủ 3 người, cả phòng sẵn sàng, bộ bài hợp lệ và không còn thay đổi chưa áp dụng. Không thêm lựa chọn thời gian hay bot Online.

## Trận đấu

Online hiển thị trạng thái lời dẫn, đồng hồ kim kèm giờ số và bộ đếm hành động giữa màn hình. Khi reconnect giữ bảng hiện tại ở trạng thái khóa thao tác. Mobile ưu tiên panel hành động trong vùng nhìn, tránh phụ thuộc hover. Kết quả lấy đội thắng từ các vai cuối của những người thắng do engine cung cấp; phục hồi bài giữa ban đầu từ các lần hoán đổi đã công bố khi trận hoàn tất. Không tạo kết quả mới, không tiết lộ bài chưa công bố.

## Giới hạn

Không sửa workflow Pass & Play, Bot Local, luật, độ dài pha hành động hoặc thứ tự lời dẫn. Các tên vai chung được đồng bộ theo bộ bản ghi tiếng Việt (Hội kín, Kẻ phản bội).
