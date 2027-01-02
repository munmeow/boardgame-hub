# GDD — <Game Name>
Status: Draft / Approved / Superseded | Version: | Owner: | Game ID:
Branch / Progress link / How to Play link / Test & Release link:
Scope lifecycle: Open / Closed / Maintenance; approval date:
## Identity
Chủ đề, đối tượng, số người, thời lượng, độ khó, asset rights.
## Scope
Mode: Local / Online / Online-only; lý do và mode không thuộc scope. Engine headless test dù không có Local UI.
AI (lobby bot, takeover, difficulty), spectator, replay, history, ranking/account: mặc định không thêm nếu chưa duyệt. Snapshot phục hồi riêng với history; không mặc định bật snapshot Local. Turn time mặc định Unlimited; timer bắt buộc theo luật ghi rõ ở State & Turn.
## Objective & Components
Mục tiêu thắng; bảng ID, số lượng, dữ liệu, public/private.
## Setup
Thứ tự khởi tạo, RNG, người bắt đầu, tài nguyên.
## State & Turn
State fields, phase, decision type, transition, vòng tiếp theo; phase deadline/timeout/default action/pause-resume nếu có. Public/private per phase: actor, projection, action acknowledgement, log/narrator. Không tính luật từ UI/animation.
## Action matrix
| Action | Actor/phase | Preconditions | State changes | Invalid cases |
|---|---|---|---|---|
## Scoring & Endgame
Công thức, thời điểm tính, trigger, lượt cuối, tie-break, deadlock, pass nếu có.
## Edge cases
Cạn tài nguyên, đầy giới hạn, không còn nước đi, đồng thời, bỏ cuộc; mô tả kết quả mong đợi.
## Local recovery & private handoff (N/A nếu không có Local)
- Recovery: none / active snapshot approved; lý do, approval, key/schema/version, validation/invariant, retention (finished policy), commit trước presentation, explicit discard và handling invalid/unavailable/write/clear. Không dùng Online ResumeRooms hoặc history để phục hồi Local; không mở rộng persistence nếu chưa duyệt.
- Privacy: public/seat-specific, trusted device, hidden information storage policy, neutral handoff, revoke/unmount on hide/background/transfer/exit, confirmed action same-seat only, UI privacy limits. Memory-only nếu GDD yêu cầu; không lưu secrets, public log/narration không tiết lộ pha bí mật.
- Mapping shared APIs và ca QA theo `docs/framework-v55-local-recovery-audit.md` ở repository. Ghi N/A khi không hỗ trợ.
## Online policy
Room size, visibility, host transfer, ready, reconnect grace, takeover/no takeover, TTL, timeout, forfeit, rematch, private view, chat policy nếu có. Snapshot restore, no-history/retention, server authority, independently configured Preview and Production.
## UX & Theme
Layout desktop/mobile/landscape, shared Inter, theme tokens, EN/VI, How to Play trước trận, shared results overlay/View Board, animation/audio/reduced motion, accessibility.
## Test plan
Given/When/Then cho từng action, invariant, seed, integration, E2E.
## Decisions
Ngày | quyết định | lý do | người duyệt. Không triển khai luật chưa chốt. Khi có thay đổi, ghi version và đồng bộ engine/data, How to Play, test plan, progress. Không sửa quyết định lịch sử để giả vờ khớp code.
## Asset & data provenance
| Asset/data ID | Path | Original creator/source | Permission/license | Date / limitations |
|---|---|---|---|---|
## Handover
Scope approved/closed date, link progress and test release, baseline frontend/backend, known limitations; not a declaration of QA PASS.
