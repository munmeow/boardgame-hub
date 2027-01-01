# The Last Moon · Nghiệm thu Online Phase 9.1

01/01/2027 · Luật v1.1 · Nghiệm thu chức năng và hồi quy; kiểm tra thiết bị độc lập còn mở.

## Bằng chứng

Kiểm tra nền tại e7c8a55 (mã runtime c05f856). Một ván hoàn chỉnh qua Internet trên ba tab Chrome (1363 × 936): cấu hình bộ bài hợp lệ, tạo/tham gia phòng, ready/start, xác nhận vai, đêm, tải lại và nhận lại ghế, chat, đổi ngôn ngữ, thảo luận, đổi mục tiêu biểu quyết trước khi khóa, phiếu kín, kết quả đồng nhất, xem bàn, rematch. Quan sát 22:00–06:00 và bộ đếm hành động, phần tử audio tải/phát; sau reload phải tương tác để mở lại audio do autoplay của Chrome. Không thấy tràn ngang tại màn hình đã kiểm tra. Đây không phải ba thiết bị độc lập hay kiểm tra thính giác.

| Kiểm tra tự động | Kết quả |
|---|---|
| Engine/room/clock sau sửa | 17/17 |
| Tất cả cấu hình bộ bài hợp lệ (3–10 ghế) | 3.154 |
| Ván mô phỏng engine (3 seed/chiến lược mỗi cấu hình) | 9.462 |
| Kiểm tra projection riêng tư | 1.455.078 |
| Ván phòng server trong tiến trình | 200 |
| Tạm dừng / kết nối lại giả lập | 200 |
| Công bố kết quả | So với oracle độc lập từ GDD, đạt |

Tái lập sau npm ci từ thư mục gốc:

```sh
npm run build -w @boardgame-hub/game-core
npm run build -w @boardgame-hub/the-last-moon
node apps/server/test/the-last-moon-acceptance.mjs
```

## Phát hiện và sửa

- Pha nhận vai và chuẩn bị biểu quyết: yêu cầu đồng thời hợp lệ có thể bị từ chối do revision toàn phòng đổi. Cho phép revision cũ hợp lệ chỉ trong cùng pha, cùng ván và đúng loại xác nhận; vẫn kiểm tra socket, trạng thái và tính hợp lệ của hành động. Các lựa chọn bí mật không nới revision.
- Bot tiếp quản dùng cùng đường cập nhật revision riêng như người chơi, tránh phát tín hiệu công khai về thời điểm hoàn tất hành động bí mật.
- Regression kiểm tra cùng snapshot, revision sai / pha cũ / ván cũ / xác nhận lặp, phiếu kín của bot. Socket.IO test gửi xác nhận đồng thời.

## Giới hạn nghiệm thu

CI và trạng thái triển khai phải được kiểm tra lại tại commit sửa. Chưa xác nhận trên iOS/Safari hoặc điện thoại thật 390px, nghe đánh giá chất lượng bản ghi, tải đồng thời nhiều phòng thật, cân bằng thực tế, hoặc full regression toàn Hub. Không nghiệm thu lại Local/AI theo phạm vi đã duyệt. Phòng in-memory có thể mất khi Render restart; không có migration.

---

# The Last Moon · Bàn giao phạm vi Online Phase 9.0

01/01/2027 · Luật v1.1 · **Hoàn thành phạm vi tính năng Online; nghiệm thu thiết bị còn mở**

Bản triển khai Phase 8.0 đã được xác nhận trên Production (frontend và server cùng commit [cf49103](https://github.com/munmeow/boardgame-hub/commit/cf4910371a2b3c6223db73883a786fff1d9373e2)), CI hai workflow thành công. Kiểm tra thủ công giới hạn trên Chrome: tạo một phòng riêng ba người, tham gia/ready/start, xác nhận vai, vào pha đêm, quan sát đồng hồ và bộ đếm, kiểm tra phần tử media đã tải và phát bản ghi lời gọi ngủ cùng âm nền. Đây không phải nghiệm thu thính giác hoặc toàn bộ trận trên thiết bị độc lập.

Phase 9.0 bổ sung đồng bộ nhịp đêm, chat giữ bản nháp và chống trùng, thảo luận/phiếu kín, điều khiển âm thanh, focus modal và trải nghiệm màn hình nhỏ. Socket test hiện hành được mở rộng để kiểm tra mẫu thời gian cùng revision, chat idempotency, chỉ người gửi nhận ID và từ chối tin nhắn của ván cũ; workflow tiếp tục kiểm tra 3–10 ghế từ đầu đến rematch. Bằng chứng triển khai được xác minh 01/01/2027 tại commit [c05f856](https://github.com/munmeow/boardgame-hub/commit/c05f8561e2d361332eff30f65465bedbfea1e5fb): [The Last Moon Engine](https://github.com/munmeow/boardgame-hub/actions/runs/53043152635) và [Astral Dominion Demo](https://github.com/munmeow/boardgame-hub/actions/runs/53043152629) thành công; Vercel `dpl_AZKJCsamN5iBy1F1TEh5iBGNvyWK` READY (Production), Render [dep-dcrcpbijnfac739n81gg](https://dashboard.render.com/web/srv-dc4rh1d6e07s738cqkgg/deploys/dep-dcrcpbijnfac739n81gg) live cùng SHA. CI bao gồm build web và các ca vòng đời Socket.IO, không thay thế nghiệm thu thủ công trên thiết bị.

| Gate | Trạng thái tại thời điểm ghi tài liệu |
|---|---|
| Phạm vi code Online | Hoàn thành theo thiết kế đã duyệt |
| Luật/engine | Không thay đổi |
| Local/Bot | Ngoài phạm vi đợt này |
| CI Phase 9.0 | Hai workflow thành công tại c05f856 |
| Vercel và Render Phase 9.0 | READY / live cùng SHA c05f856 |
| Kiểm thử thực tế nhiều thiết bị, mobile 390px / desktop 1440px, iOS audio | Chưa nghiệm thu đầy đủ |
| Hồi quy toàn Hub / cân bằng | Chưa chạy mở rộng |

Không thay đổi dữ liệu, không yêu cầu migration. Phòng Online vẫn nằm trong bộ nhớ tiến trình; triển khai server có thể làm mất phòng đang chơi. Nếu phát sinh lỗi, ưu tiên sửa trong phạm vi Online; không thay luật hoặc mở lại Local/Bot nếu chủ dự án không yêu cầu.

---

## Hồ sơ nghiệm thu trước Phase 9.0

# The Last Moon · Nghiệm thu và bàn giao Phase 8.0

31/12/2026 · Luật v1.1 · **Đã phát hành · Nghiệm thu một phần**

[GDD](the-last-moon.md) · [Cách chơi](the-last-moon-how-to-play.md) · [Tiến độ](the-last-moon-progress.md) · [Local](https://boardgame-hub-psi.vercel.app/#/games/the-last-moon) · [Online](https://boardgame-hub-psi.vercel.app/#/games/the-last-moon/online)

## Bản đang phục vụ

| Thành phần | Mốc đối chiếu | Kết quả |
|---|---|---|
| Vercel | [84a1449](https://github.com/munmeow/boardgame-hub/commit/84a1449789982f730fd8aade796da99954821291) · `dpl_63Hnu4rd7aa1DToKPjE4WQDAy5ev` | READY, alias boardgame-hub-psi.vercel.app |
| Render | [570c5d3](https://github.com/munmeow/boardgame-hub/commit/570c5d331ef108fd60c6590978e552ff07f98dec) · [dep-dcr706mi0phs73f0vh40](https://dashboard.render.com/web/srv-dc4rh1d6e07s738cqkgg/deploys/dep-dcr706mi0phs73f0vh40) | live, không có thay đổi mã chạy server hoặc engine của game từ mốc này tới bản kiểm thử |
| Kiểm thử | [f92c3c7](https://github.com/munmeow/boardgame-hub/commit/f92c3c7e7f4a5d6e485e4aa5ea0d520942aee028) | Chỉ thay đổi tệp kiểm thử server. Vercel ghi CANCELED cho lần dựng này. Bản web đang chạy vẫn là 84a1449. |

## Bằng chứng tự động

[Nhật ký job](https://github.com/munmeow/boardgame-hub/actions/runs/53000978368/job/164106804662) · [Workflow](../.github/workflows/the-last-moon.yml) · Node 24 · Ubuntu 24.04 · [Kiểm tra hồi quy Astral Dominion](https://github.com/munmeow/boardgame-hub/actions/runs/53000978475) thành công riêng.

| Nhóm | Đạt | Phạm vi |
|---|---:|---|
| Engine | 9/9 | Chia bài theo seed, bảo toàn thẻ, bộ tùy chỉnh, vai bí mật, bot, đồng phiếu, Thợ săn và Thợ thuộc da |
| Scaffold | 2/2 | Tạo workspace và từ chối đầu vào không hợp lệ |
| Đồng hồ độc lập | 3/3 | Thời lượng, tạm dừng, hết hạn của mô-đun đồng hồ riêng |
| Phòng | 5/5 | Ready, dữ liệu riêng, tiếp quản ở 120 giây, thời lượng đêm, chat và phiếu kín |
| Registry | 5/5 | Route, liên kết cũ, RNG, phân tách Local và Online |
| Socket.IO | 8/8 | Một ván cho từng số người từ 3 đến 10, gồm kết quả và chơi lại |
| **Tổng** | **32/32** | Build web thành công riêng, không cộng vào số ca |

[Ca Socket.IO](../apps/server/test/the-last-moon-socket.test.mjs) mở các kết nối WebSocket độc lập tới server trên loopback, dùng đồng hồ giả lập. Ván ba người kiểm tra chat và không phát sự kiện cho người khác khi khóa phiếu. Với 4–10 người, ngắt một ghế sau 5 giây đầu đêm, nối lại sau 60 giây và xác nhận còn đúng 10 giây. Sau đó thử gửi lại phiếu, so sánh góc nhìn ghế khác, bỏ phiếu vòng tròn và đối chiếu kết quả tất cả máy. Khi chơi lại, đủ ghế và mọi người đều chưa sẵn sàng.

Ca hết hạn của đồng hồ độc lập chỉ kiểm tra callback. Quy tắc thực tế do [phòng Online](../apps/server/src/the-last-moon-rooms.mjs) điều khiển. Bot tiếp quản sau 120 giây. Đây cũng là lý do cần kiểm tra riêng đường truyền qua Internet.

## Giao diện và các mục chưa nghiệm thu

Đã quan sát trên Production ở 1363 × 936 trong Phase 7.9. Local 7 người và 3 bot hiển thị 10 ghế, ba bài giữa, vai riêng và nút xác nhận. Sau khi xác nhận và chuyền máy, màn hình chỉ hiện người tiếp theo. Chưa xác minh trọn ván bằng trình duyệt.

| Còn mở | Điều kiện ghi nhận đạt |
|---|---|
| Mobile 390 px và desktop 1440 px | Chạy trọn ván Local ở hai ngôn ngữ, chọn và đổi mục tiêu, không tràn khung, che khi mất focus, xem lại bàn và chơi lại |
| Online qua Internet | Phòng thử riêng, thiết bị độc lập, link mời, tải lại, thay phiên, chuyển chủ phòng, tạm dừng, bot tiếp quản và nhận lại ghế. Không lộ vai hoặc phiếu qua UI |
| Trải nghiệm | Kiểm tra bàn phím, focus, giảm chuyển động, giọng đọc thực tế, tắt tiếng, nội dung riêng tư và hồ sơ nguồn tài sản |
| Hồi quy rộng | Ghi kết quả riêng cho hai lệnh framework-gate fast và simulations trên môi trường cô lập. CI của hai game chưa bao phủ toàn bộ Hub |
| Cân bằng | Theo dõi bộ mặc định và bot qua các ván chơi có ghi số ghế, phiên bản và tình huống. Không suy luận cân bằng từ việc test qua |

Khi bổ sung bằng chứng, ghi ngày, SHA, thiết bị, thao tác, kết quả kỳ vọng và thực tế. Không đính kèm token hay dữ liệu riêng của người chơi.

## Vận hành và khôi phục

Phòng nằm trong bộ nhớ tiến trình Render. Khởi động lại sẽ làm mất phòng. Không có lịch sử trận hoặc khôi phục xuyên lần restart. Không có migration trong Phase 8.0. Không khởi động lại server để khắc phục lỗi giao diện.

Nếu có lỗi web chặn chơi, đối chiếu bản [8150f54](https://github.com/munmeow/boardgame-hub/commit/8150f549cb1a09efd589431c576692861999b6e9) · `dpl_4f9P7JFYmhfe7HfqW8f8uJuUi3pV` trước khi phục hồi alias. Xác minh lại Hub, route Local, lời mời Online và kết quả phòng thử sau khi phục hồi. Với lỗi server, ghi nhận ảnh hưởng tới phòng đang hoạt động và kiểm tra tương thích giao thức trước khi thay phiên bản.


## Experimental AI 3.0 acceptance — 2027-01-01
Scope: candidate `8fd4adc`, not the live Production version. Functional and in-process simulation evidence PASS: 80 regressions, 86 language samples, 900 bot games, 86 scripted-human rooms per sweep (two sweeps). High-concurrency performance FAIL against 250ms timer target; live Render/browser/socket/full build and actual human acceptance NOT_RUN. Keep feature gate disabled until scheduling and actual server resource acceptance. Full figures and reproducible scripts: [AI 3.0 acceptance](the-last-moon-ai30-acceptance.md).


## Experimental AI 3.1 performance — 2027-01-01
Local scheduled-room load gate PASS (two 86-room sweeps, zero batches above 250ms); 83/83 regressions and 86/86 language classifications. CPU improved, RSS increased; actual Render headroom, browser/socket and actual human beta remain NOT_RUN. Feature remains off by default and branch unmerged. [Performance report](the-last-moon-ai31-performance.md).


## Experimental AI 3.2 memory — 2027-01-01
Local evidence PASS: 85 regressions, 86 language cases, 624 identical seeded forecasts, 172 completed room simulations with no batches >250ms; final 86-room run verifies finished-match AI memory release. RSS improved in both sweeps; actual Render headroom, socket/browser and real human beta still NOT_RUN. Keep feature disabled by default. [AI 3.2 report](the-last-moon-ai32-memory.md).
