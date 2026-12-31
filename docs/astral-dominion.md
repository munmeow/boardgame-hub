# Gemstone Dynasty — Hoàn thành phát triển / Production

**Trạng thái:** Hoàn thành phạm vi tính năng đã thống nhất, đã phát hành Production, chuyển sang bảo trì.  
**Mốc chốt:** 2026-12-31 · **Frontend release:** `57b0a28fca71f070e2d4310d428aa46ae46af3b0`.  
**Nghiệm thu:** Đã có các đợt QA trước; chưa chạy lại toàn bộ bộ kiểm thử trên commit cuối. Đây là mốc hoàn thành phát triển, không phải chứng nhận hết mọi lỗi hay cân bằng thi đấu.

## 1. Thông tin dự án

| Nội dung | Thông số |
|---|---|
| Game | Gemstone Dynasty — engine-building về thương mại đá quý |
| ID nội bộ / thư mục legacy | `astral-dominion` |
| Route chính | `#/games/gemstone-dynasty` |
| Online | `#/games/gemstone-dynasty/online` |
| Người chơi | 2–4 |
| Chế độ | Local người thật, Local với bot, Online phòng riêng/công khai hỗ trợ bot |
| Ngôn ngữ | EN/VI |
| Mục tiêu | 15 VP |
| AI | Easy, Normal, Hard, Expert |
| Thời gian | Không giới hạn mặc định; phòng Online có tùy chọn thời gian |
| Khán giả / lịch sử | Không triển khai spectator, replay, kho lịch sử trận hay xếp hạng dài hạn |

Giữ ID và đường dẫn Astral Dominion cũ để tương thích. Gemstone dùng tên, giao diện và bộ minh họa riêng; nguồn dữ liệu là JSON cấu hình đã được chủ dự án chốt. Không coi tài liệu này là chứng nhận quyền sử dụng tài sản; lưu nguồn và quyền phù hợp khi phân phối. Engine dùng hợp đồng GameEngine của Framework V2.

## 2. Đặc tả luật và dữ liệu đang phát hành

### Tài nguyên và thiết lập

| Số người | Mỗi màu đá thường | Gold | Nobles trên bàn |
|---:|---:|---:|---:|
| 2 | 4 | 5 | 3 |
| 3 | 5 | 5 | 4 |
| 4 | 7 | 5 | 5 |

Năm màu thường: Diamond, Ruby, Sapphire, Emerald, Onyx. Gold là thay thế linh hoạt khi thanh toán. Ba cấp development có 40/30/20 thẻ, mỗi hàng mở tối đa bốn thẻ; phần còn lại là bộ úp. Có 10 Nobles, mỗi Noble 3 VP.

- Lấy lần lượt từng viên đá rồi xác nhận: tối đa ba màu khác nhau; nếu ngân hàng chỉ còn một hoặc hai màu, lấy số màu khả dụng. Hoặc lấy hai đá cùng màu nếu ngân hàng có ít nhất bốn viên màu đó trước khi lấy. Không lấy Gold trực tiếp.
- Reserve tối đa ba thẻ, chọn thẻ ngửa hoặc thẻ trên cùng của bộ úp theo cấp. Nhận một Gold nếu ngân hàng còn; người khác không thấy danh tính thẻ đã reserve úp. Không có hành động đổi đá lấy Gold.
- Tổng gem trên tay tối đa **10, gồm Gold**, khi kết thúc lượt. Cho phép lấy thêm hoặc reserve nhận Gold trong lúc tay đầy; phải trả chính xác số vượt giới hạn trước khi nhận Noble/chuyển lượt.
- Purchase thẻ trên chợ hoặc đã reserve; các bonus development đã mua giảm chi phí tương ứng vĩnh viễn. Gold trả phần thiếu. Thẻ đã mua cộng điểm theo dữ liệu và cho bonus màu.
- Noble dùng số bonus card đã mua, không dùng số gem đang có. Nếu chỉ một Noble đủ điều kiện thì nhận tự động; nếu nhiều, chọn một trong lượt.
- Khi đạt ít nhất 15 VP, kết thúc sau khi hoàn tất vòng hiện tại để mọi người có số lượt ngang nhau. Xếp theo tổng VP giảm dần, sau đó ai có ít thẻ phát triển đã mua hơn thắng; nếu vẫn bằng nhau, đồng thắng. Nếu toàn bộ người chơi buộc phải pass liên tiếp ngoài vòng cuối thì kết thúc bế tắc và tính hạng bình thường.

### Nguồn dữ liệu chính thức trong repository

| File | Mục đích |
|---|---|
| [tier1.json](../apps/web/src/app/games/astral-dominion/cards/tier1.json) | 40 thẻ cấp 1 |
| [tier2.json](../apps/web/src/app/games/astral-dominion/cards/tier2.json) | 30 thẻ cấp 2 |
| [tier3.json](../apps/web/src/app/games/astral-dominion/cards/tier3.json) | 20 thẻ cấp 3 |
| [nobles.json](../apps/web/src/app/games/astral-dominion/cards/nobles.json) | 10 điều kiện Noble |
| [Hướng dẫn chỉnh dữ liệu](../apps/web/src/app/games/astral-dominion/cards/README.md) | Schema, ID, cost, bonus, PV |

Engine validate JSON và sử dụng trực tiếp các thông số cấu hình đã chốt. Không suy diễn cost từ hình ảnh, không đổi màu dựa trên thứ tự cột, không thay ID; tên nội bộ phục vụ tương thích, không hiển thị tên thẻ/Noble trên bàn. Mỗi màu bonus có 8/6/4 thẻ theo cấp. Phân bố PV mỗi màu lần lượt 7×0 + 1×1; 2×1 + 3×2 + 1×3; 1×3 + 2×4 + 1×5. Dữ liệu đã cấu hình theo yêu cầu chủ dự án; chưa tuyên bố cân bằng thi đấu dựa trên số trận thử.

## 3. Phạm vi triển khai đã đóng

| Hạng mục | Trạng thái thực hiện |
|---|---|
| Pure engine, card validation, setup 2–4, cap 10, Gold, reserve, Noble, xếp hạng | Hoàn thành |
| Local, AI 4 độ khó, lobby shared | Hoàn thành |
| Online: create/join, public/private, ready/start, rematch, room revision, reconnect | Hoàn thành code, Production đã bật |
| Bot Normal tiếp quản ghế mất kết nối quá 60 giây; reconnect lấy lại ghế | Hoàn thành code |
| Typography Inter, EN/VI, How to Play ngoài bàn | Hoàn thành |
| Artwork tối giản, gem WebP theo màu, thẻ cấp 1→2→3, deck back, Noble vuông/chess | Hoàn thành |
| Chi phí thẻ xếp dọc, chỉ số điểm (ẩn số 0, không kèm VP trên mặt thẻ), highlight đủ điều kiện mua | Hoàn thành |
| Bố cục compact desktop/mobile, thông tin ghế, gem bank, reserved/purchased/Nobles, xem collection | Hoàn thành code; viewport rất nhỏ có cuộn nội bộ |
| Purchased card stack: hiển thị mọi lá theo màu, chừa header để đọc điểm | Hoàn thành code |
| Âm thanh, turn notice, activity log không lộ tên thẻ, final-round milestone | Hoàn thành |
| Animation mua/reserve/lấy-trả gem/refill/Noble/cộng điểm, speed setting, reduced-motion | Hoàn thành code |
| Kết quả modal chung, View board, Play again, bảng xếp hạng và breakdown | Hoàn thành code |
| Spectator, lịch sử dài hạn, AI nâng cao ngoài 4 mức | Không thuộc scope |

### Quyết định thiết kế

- Bàn desktop tận dụng chiều rộng, cố gắng nằm trong một viewport; mobile giữ khả năng đọc/nhấn, ưu tiên cuộn trong panel hơn ép thẻ quá nhỏ. Không đảm bảo mọi thiết bị siêu nhỏ không cần cuộn.
- Thẻ phát triển hình chữ nhật đứng, hình minh họa tối giản trải trên mặt thẻ; mặt úp ghi cấp và số còn lại. Noble hình vuông, biểu tượng cờ vua và ô màu đại diện số development, không dùng hình gem hay tiến độ 0/4.
- Ở bảng purchased, tất cả thẻ cùng màu xếp dọc, mỗi header lộ bonus và điểm dương; thẻ trên cùng không che điểm các thẻ trước.
- Tốc độ animation xác nhận tăng khoảng 50% so với phiên bản trước: gem 900ms, mua thẻ 1140ms, reserve 1050ms, Noble 1080ms, điểm 1320ms (chưa tính delay và setting). Turn notice 2500ms, final round notice 6000ms. Bot Local có nhịp trình bày chậm hơn. Modal kết quả xuất hiện sau khoảng 1800ms ở tốc độ 1×, không trì hoãn trạng thái engine/server. Reduced motion bỏ chờ công bố kết quả.
- Giữ board cuối trận mounted phía sau `MatchResults overlay modal`; có thể View board rồi mở lại Results. Không xếp hạng trong component hiển thị.

## 4. Kiến trúc và vận hành

| Thành phần | Vị trí |
|---|---|
| Engine và rule validation | [engine.ts](../apps/web/src/app/games/astral-dominion/engine.ts) |
| Game UI | [AstralDominion.tsx](../apps/web/src/app/games/astral-dominion/AstralDominion.tsx), [astral.css](../apps/web/src/app/games/astral-dominion/astral.css) |
| AI | [bot.ts](../apps/web/src/app/games/astral-dominion/bot.ts), [Gemstone AI design](gemstone-ai.md) |
| Online adapter | [gemstone-rooms.mjs](../apps/server/src/gemstone-rooms.mjs), [useGemstoneOnline.ts](../apps/web/src/app/games/astral-dominion/useGemstoneOnline.ts) |
| Shared framework | [Shared Match Presentation](shared-match-presentation.md), [Framework Developer](framework-developer.md), [Playbook](new-game-playbook.md) |

Server compile engine chung sang JS tại `apps/server/dist/gemstone/` trước khi chạy; khắc phục `ERR_UNKNOWN_FILE_EXTENSION` trên Render Node 22.16. Không có engine online thứ hai. Namespace Socket.IO `/gemstone` dùng PersistentSeatRooms/registerSeatSocket, snapshot riêng mỗi ghế, validate match/revision/actor/action; returnBatch atomic. Bot Normal takeover dùng worker pool và kiểm tra job còn hợp lệ; reconnect tiếp tục cùng ghế, không phát lại mutation cũ một cách mù quáng.

Không lưu kho lịch sử trận hoặc replay. Code vẫn duy trì **snapshot khôi phục ván Local gần nhất** qua `bgh.gemstone.local-match.v1` (có thể là ván đã kết thúc) và **snapshot phòng Online** trong SQLite `gemstone_rooms` nhằm resume. Không nhầm persistence vận hành với tính năng history; không xóa DB/snapshot để chữa lỗi giao diện.

## 5. Release baseline và bằng chứng

### 2026-12-30 — phát hành ban đầu (lịch sử)

- Frontend Production `b6d753ab67e2764106cb76e958fa8cb894c08135`, Vercel `dpl_2dY2ZKrnyzJdmLLySxH1wStFW1hV` READY; thời điểm này Local được phát hành trước, Online chưa mở.
- CI [52724488836](https://github.com/munmeow/boardgame-hub/actions/runs/52724488836): fast gate (278 tests), Rail/Mosaic simulations (200 + 100), local smoke, online Gemstone hai client đều được ghi nhận pass trong báo cáo release cũ.
- Sau khi xử lý runtime Render, Online được bật. Tài liệu release giai đoạn 7.4 ghi nhận bốn browser tab vào cùng phòng Production, start, reserve úp (riêng tư), lấy gem và resume sau reload. Đây là bằng chứng lịch sử, không phải test trên phiên bản cuối.
- Rollback của lần phát hành ban đầu: `dpl_BnJ92Q56M7sjMyzcfrPqKmxSkozd`, SHA `dc418304f25b895bcaa50ebbae056760da951e94`.

### 2026-12-31 — hoàn thành phạm vi

| Môi trường | Baseline code | Deployment / trạng thái |
|---|---|---|
| Production frontend (main) | `57b0a28fca71f070e2d4310d428aa46ae46af3b0` | [dpl_GF9feyn7oHcDeG4o3ebovgX5BTMq](https://vercel.com/crescent24/boardgame-hub/GF9feyn7oHcDeG4o3ebovgX5BTMq) · READY |
| Preview frontend (`preview/render-gemstone-fix`) | `57b0a28fca71f070e2d4310d428aa46ae46af3b0` | [dpl_AmgetUUMsZMNG4WjgFvL7X8Rap9C](https://vercel.com/crescent24/boardgame-hub/AmgetUUMsZMNG4WjgFvL7X8Rap9C) · READY |
| Production Render backend | `1f3b66239b725b05d2e9b9fa6ba1af470f3479cd` | boardgame-hub · live · Free |

Production: [Gemstone Dynasty](https://boardgame-hub-psi.vercel.app/#/games/gemstone-dynasty). Preview: [release build](https://boardgame-ofa4g4brb-crescent24.vercel.app/#/games/gemstone-dynasty) (có thể yêu cầu quyền Vercel). Kiểm tra lúc chốt: hai frontend READY đúng cùng SHA; diff từ backend live đến baseline frontend không có thay đổi ở server, engine, bot hoặc card data. Đây là kiểm tra tương thích nguồn, không thay thế kiểm thử online trực tiếp. Tài liệu commit sau baseline có thể không tạo bản frontend mới, không cần deploy/restart backend vì thay đổi tài liệu.

Các mốc cuối:
- `6bddb142`: tối ưu trình bày, memoization và đo layout.
- `0157f9d2`: mobile compact, tăng timeout kết nối/automatic retry, sửa kỳ vọng unit test bị cũ.
- `9dbee716`: xếp tất cả development đã mua, không che điểm.
- `57b0a28f`: animation dài hơn và kết quả đồng bộ framework.

Trong đợt QA trước chỉnh sửa cuối, unit test được báo cáo 66/68; hai kỳ vọng cũ (nhật ký ẩn tên và gain âm thanh theo volume) đã được chỉnh trong `0157f9d2`. Chưa xác nhận lại bộ test trên commit cuối; không ghi 68/68 như kết quả CI mới. Không thực hiện kiểm thử mới khi chỉ cập nhật tài liệu.

## 6. Bảo trì sau khi đóng dự án

- Render Free có thể sleep/cold start; từng ghi nhận HTTP 502 rồi phục hồi ở lần gọi tiếp theo. Frontend đã nới kết nối 30s và tự retry; không đảm bảo loại bỏ cold start. Muốn uptime luôn bật, chủ dự án quyết định chi phí riêng. Không restart/nâng gói tự động.
- Frontend Preview và Production có cấu hình endpoint riêng; kiểm tra `VITE_GEMSTONE_SERVER_URL` trước khi thử Online. Chưa xác nhận có một backend Preview Render độc lập tại mốc này; **không dùng phòng Production để QA Preview**. Không coi Vercel READY là chứng nhận backend Preview.
- Khi có yêu cầu kiểm thử, chạy trên scratch DB: `npm run test:framework`; `npm exec -w web -- vitest run src/app/games/astral-dominion src/app/experience/experience.test.ts`; `npm run build:gemstone -w @boardgame-hub/server`; `npm run test:gemstone -w @boardgame-hub/server`; `bash scripts/qa/framework-gate.sh fast`. QA browser: `scripts/qa/astral-demo.py`, `scripts/qa/gemstone-online.py`; benchmark: [Gemstone AI](gemstone-ai.md).
- Regression cần ưu tiên ở lần QA được yêu cầu: mobile portrait/landscape, stack nhiều thẻ có điểm, kết quả → View board → Results, notification/reduced motion, đủ 4 người có 7 gem mỗi màu, overflow khi reserve Gold, bỏ cuộc/takeover/reconnect, đồng điểm, pass/stalemate, hidden card privacy.
- Rollback: chọn cặp frontend/backend tương thích; baseline trước thay đổi modal là commit `9dbee716` (frontend) với cùng backend live. Không reset hoặc xóa DB. Đối chiếu SHA và trạng thái deployment trước thao tác.
- Không mở phạm vi tính năng lớn hay AI tiếp nếu chủ dự án chưa yêu cầu. Công việc mới chuyển sang game tiếp theo trên nhánh Preview riêng; không kéo code game mới vào Gemstone hoặc Production khi chưa được duyệt.

**Tổng kết:** Phạm vi phát triển Gemstone Dynasty đã đóng và Production đã phát hành. Giữ các ghi chú QA/vận hành ở trên làm backlog bảo trì; chỉ mở lại phát triển khi có bug hoặc yêu cầu thay đổi được xác nhận.
