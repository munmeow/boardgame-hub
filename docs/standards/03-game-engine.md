# 03 — Game Design & Engine
Trước code, duyệt GDD theo mẫu. Xác định mục tiêu, setup, tài nguyên, action, phase, scoring, tie-break, deadlock, hidden information, random, policy bỏ cuộc. Mọi state chưa kết thúc phải có hành động hợp lệ hoặc chuyển phase/điều kiện kết thúc đã đặc tả. Không tự thêm pass, đổi tài nguyên hay luật hòa khi chưa duyệt.
## Contract Framework V2
Tham chiếu packages/game-core/src/types.ts: setup(players,rng), decision(state), isLegalAction(state,actor,action), applyAction(state,actor,action,rng), viewFor(state,viewer), results(state), advance(state,rng) nếu có phase tự động. Kiểm tra chữ ký thực tế trước khi code.
Decision: sequential, simultaneous, automatic, finished. Engine thuần, JSON-serializable, không React/DOM/socket/storage/đồng hồ thực; RNG inject, state mới, action payload nhỏ và validate chặt. Local/Online dùng cùng luật. Bot chỉ nhận view an toàn và qua validator.
## Bất biến và edge cases
Kiểm tra bảo toàn tài nguyên, ID duy nhất, giới hạn, sai lượt, payload hỏng, thiếu tài nguyên, hành động bị từ chối không đổi state, phase tự động, đồng điểm, kết thúc, không còn nước đi. Không lộ deck/hand/token/RNG tương lai qua viewFor. Mô phỏng seed cố định có giới hạn bước, ghi seed lỗi. Win rate không chứng minh cân bằng.
## Dữ liệu và quyền
Dữ liệu tĩnh có version, ID ổn định, kiểm tra trùng và số lượng. Artwork/tên/nội dung nguyên bản hoặc có quyền sử dụng. Ghi nguồn asset. Thay đổi luật phải cập nhật GDD, engine, test, How to Play và release note.
