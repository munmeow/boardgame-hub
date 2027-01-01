# The Last Moon — Chuẩn UI Online

## Phạm vi

Dùng OnlineLobbyFrame, RoomEntry và WaitingRoom của Boardgame Hub. Giữ theme xanh đêm và vàng, cùng font Inter của Hub. The Last Moon hỗ trợ phòng công khai và phòng riêng, mã 6 ký tự. Loại phòng mặc định là riêng tư; danh sách phòng công khai dùng component chung và chỉ hiển thị phòng đang chờ, còn chỗ và có người thật đang kết nối. Không có tùy chọn giới hạn lượt. Tên người chơi dùng hồ sơ nickname chung. Chủ phòng không cần Ready; chỉ người chơi khác cần xác nhận, bot tự sẵn sàng. Mọi ghế người thật phải kết nối, đủ số người và bộ bài hợp lệ.

## Phòng chờ

- Desktop: danh sách người chơi và bộ nhân vật đặt cạnh nhau. Mobile: xếp dọc, nút có mục tiêu thao tác tối thiểu 44 px.
- Hiển thị bộ mặc định hoặc bộ đã áp dụng, nhóm số lượng theo vai trò. Khi dưới 3 người, hiển thị bản xem trước và khóa chỉnh sửa.
- Chủ phòng chỉnh sửa từ bộ đang dùng, thấy số lá cần chọn và lý do bộ bài không hợp lệ. Dùng inventory và validateDeck từ engine. Chỉ gửi configure khi người dùng xác nhận áp dụng; thay đổi danh sách ghế đặt lại bản nháp; server cũng đặt lại readiness khi cấu hình thay đổi.
- Nút bắt đầu chỉ bật khi kết nối, đủ 3 người, cả phòng sẵn sàng, bộ bài hợp lệ và không còn thay đổi chưa áp dụng. Không thêm lựa chọn thời gian hay bot Online.

## Trận đấu

Online hiển thị trạng thái lời dẫn, đồng hồ kim kèm giờ số và bộ đếm hành động giữa màn hình. Khi reconnect giữ bảng hiện tại ở trạng thái khóa thao tác. Mobile ưu tiên panel hành động trong vùng nhìn, tránh phụ thuộc hover. Kết quả lấy đội thắng từ các vai cuối của những người thắng do engine cung cấp; phục hồi bài giữa ban đầu từ các lần hoán đổi đã công bố khi trận hoàn tất. Không tạo kết quả mới, không tiết lộ bài chưa công bố.

## Giới hạn

Không sửa workflow Pass & Play, Bot Local, luật, độ dài pha hành động hoặc thứ tự lời dẫn. Các tên vai chung được đồng bộ theo bộ bản ghi tiếng Việt (Hội kín, Kẻ phản bội).

## Hoàn thiện Online — Phase 8.1–9.0 (01/01/2027)

- Đồng hồ lấy lại mẫu thời gian riêng của ghế khi sync định kỳ hoặc mở lại tab, kể cả khi revision chưa thay đổi. Các game khác giữ cơ chế chỉ nhận revision mới; không phát thêm trạng thái riêng của người chơi.
- Mục tiêu đêm và phiếu chưa khóa là lựa chọn tạm, xóa khi đổi slot/phase hoặc gián đoạn kết nối. Chỉ hiển thị phiếu đã khóa cho chính người bỏ phiếu cho tới khi engine công bố kết quả.
- Chat có luồng tin nhắn, tự cuộn nếu đang theo dõi cuối danh sách, nút xem tin mới khi đọc tin cũ, giữ bản nháp chưa được xác nhận và request ID riêng cho phép gửi lại cùng tin nhắn mà không tạo bản sao. Server xác thực match và lưu tối đa 200 tin của ván hiện tại; không lưu lịch sử sau ván. ID gửi lại chỉ được trả cho chính người gửi.
- Thảo luận hiển thị số ghế đồng ý, phân biệt chờ kết thúc lời dẫn bình minh với đã sẵn sàng bỏ phiếu; không tự ép thời gian, không công khai lựa chọn phiếu của ghế khác.
- Nút âm thanh tách riêng, sắp xếp gọn trên điện thoại; thao tác bật có thể mở khóa media bằng đoạn im lặng ngắn. Tiếp tục dùng 26 bản ghi tiếng Việt đã có và hai âm nền. Không phát lại lời dẫn bình minh tiếng Anh chỉ vì cue kết thúc.
- Kết quả dùng modal chung, trả focus về nút xem kết quả khi đóng, dịch lỗi Online và hướng dẫn ghế không phải chủ phòng chờ chơi lại. Local và bot không thay đổi.

