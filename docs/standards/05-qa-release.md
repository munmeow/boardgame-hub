# 05 — QA, Release & Definition of Done
## Gates
Theo [Playbook v2](../new-game-playbook.md), lưu riêng code, deploy và QA. Khi chủ dự án chỉ yêu cầu triển khai, chuẩn bị testcase/ghi trạng thái nhưng không tự chạy benchmark/smoke/E2E. Giữ cấu hình CI và release gate hiện hành; không đánh dấu PASS từ build.
1. GDD duyệt, đủ luật và edge cases.
2. Engine unit test + seed simulation, không cần UI vẫn hoàn thành trận.
3. Local nếu scope: setup đến kết quả/rematch, responsive 390/1440, không lỗi console nghiêm trọng. Online-only: Local N/A; demo và E2E ở pipeline nhiều client, không tự tạo Local.
4. Online nếu scope: min–max client theo GDD độc lập, ready/start, legal/illegal, private view, reconnect/reload, stale/duplicate, forfeit, rematch, persistence/restart nếu hỗ trợ.
5. UX: VI/EN đủ, How to Play ngoài bàn, keyboard/focus, reduced motion, sound, touch, asset rights.
6. Regression game cũ; Preview riêng, browser test qua Internet nếu online.
7. Production: kiểm tra Vercel frontend và Render backend độc lập, health/namespace, phiên bản tương thích, smoke phòng thử riêng; không coi READY là đủ.
## Commands
```sh
npm ci
bash scripts/qa/framework-gate.sh fast
bash scripts/qa/framework-gate.sh simulations
```
Bổ sung test game mới vào gate; chạy đúng workspace. Không chạy test phá hủy trên DB Production. Dùng scratch ROOM_DB_PATH. Ghi commit SHA, môi trường, command, kết quả, seed và lỗi còn lại. Không đánh dấu pass khi chưa chạy.
## Release
Feature/Preview → QA → merge main → kiểm tra deployment cả hai dịch vụ → smoke → release note. Nếu lỗi, dừng rollout, xác định frontend/backend, rollback bản tương thích; không rollback schema mù. Docs-only không chạy test gameplay, không restart server; rà soát link và không tuyên bố deploy thành công nếu chưa xác minh. Chỉ sửa code/triển khai theo scope được duyệt. Khi chủ dự án yêu cầu release trước QA, ghi khác biệt rõ ràng giữa build, deployment, QA NOT_RUN/DEFERRED và nghiệm thu PASS; không tự miễn gate.
## Done
Dùng mẫu Test & Release; mọi mục bắt buộc pass hoặc N/A có lý do. Ngoại lệ được chủ dự án duyệt. Cập nhật GDD, How to Play, [nhật ký triển khai](../templates/development-progress.md) và Test & Release cùng thay đổi luật/kiến trúc. Khi đóng scope, ghi baseline, evidence theo từng SHA, backlog và trạng thái maintenance; việc đóng phạm vi không tự động chứng nhận QA. 
