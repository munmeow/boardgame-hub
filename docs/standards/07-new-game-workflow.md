# 07 · Quy trình chuẩn xây dựng game mới — V5
Cập nhật 2027-01-03. Đọc [playbook](../new-game-playbook.md) và [đặc tả components](06-shared-components.md).

## Mặc định
Game nguyên bản hoặc có quyền sử dụng tài sản. EN/VI, Inter, How to Play ngoài bàn. Local/Online/AI theo scope duyệt; không tự thêm spectator, lịch sử trận, xếp hạng, tài khoản. Không giới hạn thời gian trừ cơ chế/setting đã duyệt. Không tự sửa luật hoặc giao diện game đã phát hành. Local recovery không mặc định bật: GDD chốt active snapshot, retention và privacy handoff riêng với Online reconnect và result statistics.

| Giai đoạn | Đầu ra bắt buộc |
|---|---|
| 0. Brief | Ý tưởng, min/max, mode, asset và scope được chốt |
| 1. GDD | Setup, phase/turn, actions, tie/win, edge cases; mô phỏng được một ván |
| 2. UX | Wireframe Hub/Lobby/Board/Results desktop/mobile; mapping shared components; duyệt |
| 3. Scaffold | Workspace private, engine contract, templates, manifest draft, lockfile |
| 4. Engine | Pure setup/decision/isLegalAction/applyAction/viewFor/results; inject RNG; advance khi automatic |
| 5. UI/mode | Board riêng, UI chung, demo end-to-end theo phạm vi, EN/VI |
| 6. Online nếu có | Registry/directory, lifecycle, connection, session/reconnect, view riêng, revision |
| 7. AI nếu có | Chỉ dùng viewFor, legal action, độ khó duyệt, test không gian lận |
| 8. QA | Build/lint/unit/contract/server/browser/matrix; chạy theo yêu cầu chủ dự án; lưu kết quả thật |
| 9. Release | Preview cô lập game mới, duyệt, deploy, SHA/health/rollback, đóng scope |

## Điều phối AI Agent và review UI
- Trước mỗi nhiệm vụ đọc [AGENTS.md](../../AGENTS.md), [WORKFLOW.md](../../.agents/WORKFLOW.md), [SKILL-REGISTRY.md](../../.agents/SKILL-REGISTRY.md); chọn skill theo loại thay đổi, đọc COMPATIBILITY.md và tham chiếu cần thiết.
- Giai đoạn 2 (UX): UI/UX Pro Max đề xuất layout và mapping shared components, Impeccable review hierarchy, density, responsive; giữ theme riêng và token chuẩn.
- Giai đoạn 5 (UI/mode) và các thay đổi frontend ở giai đoạn 6–7: triển khai API dùng chung, Impeccable polish khi cần; Emil chỉ áp dụng cho motion có liên quan, không điều khiển luật/đồng hồ server.
- Trước commit mỗi đợt sửa frontend: final static review bằng Vercel Web Design Guidelines trên diff và consumer liên quan, ghi findings và review lại sau chỉnh sửa. Không bắt buộc skill UI cho engine/backend thuần.
- Giai đoạn 8–9: ghi tách biệt static review, CI, QA và deployment theo mẫu WORKFLOW.md; không tự chạy manual/browser/E2E QA, không bỏ CI gate.

## Khởi tạo
```sh
node scripts/scaffold-game.mjs new-game "Tên Game"
npm install
npm run build -w @boardgame-hub/game-core
```
Scaffold không ghi đè thư mục cũ, không publish route. Sinh src/index.ts, test/contract.test.mjs, FRAMEWORK-INTEGRATION.md, framework-integration.json (draft, releaseApproved=false) và docs/ chứa GDD, progress, How to Play, Test & Release, assets. Thêm apps/web/src/app/games/<game-id>/ có chủ đích; thêm server rooms khi Online. Cập nhật registry, route, workspace dependencies và public provider khi đủ scope. Thêm entry compliance với backendContract room-lifecycle-v5.

## Tích hợp framework
1. Engine và projection trước: một luật cho mọi mode. 
2. Mapping màn hình → component trong 06; mở rộng shared API tương thích nếu thiếu capability, không copy lobby/transport.
3. UI dùng semantic tokens, Inter, EN/VI, CommonDialog; board/theme riêng.
4. Online dùng PersistentSeatRooms + registerSeatSocket; useRoomConnection; server xét quyền và state. Không tạo legacy wire mới. Host không cần Ready, mọi khách connected/ready, bot sẵn sàng.
5. Progress phân biệt code, QA và deploy; ghi SHA, ngày, phạm vi, ngoại lệ và bằng chứng.

## Ma trận QA tối thiểu
| Nhóm | Ca |
|---|---|
| Engine | Min/max, phase, tie/win, RNG, action sai/đúng, invariant, projection bí mật |
| Lobby | Create/join public/private; ready/start, bot/full, invite, leave/host transfer |
| Transport | Cold start, ACK mất, reconnect/resume, replaced/kicked, stale snapshot, double action, restart |
| Match | Action/actor, phase, timer nếu có, riêng tư nhiều client, kết thúc/rematch |
| Local recovery/handoff nếu duyệt | Reload phase, commit trước motion, legacy/invalid/blocked, clear, private seat handoff và stale callback; N/A cho mode không hỗ trợ |
| UI | Desktop/mobile, keyboard, EN/VI, font, overflow, loading/empty/error; regression cả sáu game khi shared thay đổi |
| Release | Build/lint/CI/framework compliance/browser cô lập; SHA, health, rollback |

Lệnh theo README và scripts/qa/framework-gate.sh. Chạy regression tổng hợp một lượt sau các giai đoạn theo yêu cầu. Không xóa test, tắt gate hay suy ra pass chỉ từ build. Simulation/bot benchmark chỉ khi yêu cầu.

## Definition of Done
- [ ] GDD, how-to-play song ngữ, progress, assets, integration manifest và test-release hoàn chỉnh.
- [ ] Shared components/transport/lifecycle đúng, exception được duyệt; engine tách UI và server kiểm tra action.
- [ ] Các mode được duyệt chơi được; không quảng bá mode chưa xong.
- [ ] GDD ghi rõ Local recovery/retention và handoff policy (kể cả không hỗ trợ); dùng API V5.5 cho capability được duyệt, xem [tổng kết V5.5](../framework-v55-local-recovery-audit.md#v555--closure-and-new-game-contract-2027-01-03).
- [ ] Với thay đổi frontend: ghi skill thực sự đọc, mapping shared component, final static Vercel review và findings còn lại.
- [ ] QA có kết quả thực tế theo SHA; ghi ca chưa chạy/lỗi.
- [ ] Preview cô lập trước game mới, Production sau duyệt; rollback bằng SHA cũ nếu cần, không reset dữ liệu tùy tiện.
- [ ] Chốt scope, chuyển bảo trì; không tự mở vòng tối ưu vô hạn.

## Gate đăng ký V5.1
Scaffold mới không mặc định khai báo Local/Online route. Giữ manifest `status: "draft"` khi engine chưa tích hợp, không đưa vào registry. Khi đủ scope demo, hoàn thiện và chuyển năm bản nháp từ package docs/ ra `docs/<id>.md`, `docs/<id>-progress.md`, `docs/<id>-how-to-play.md`, `docs/<id>-test-release.md`, `docs/<id>-assets.md`; đặt `status: "integrated"`, khai báo boolean local/online/ai khớp phạm vi. Chỉ đặt releaseApproved=true khi chủ dự án duyệt phát hành main. Với nhánh Preview, có thể dùng integrated và false. CI trên PR vào main/push main yêu cầu true. Kiểm tra registry, provider public và tài liệu không thay thế nghiệm thu; mọi game mới phải bổ sung ca kiểm thử provider/engine/browser tương ứng.
