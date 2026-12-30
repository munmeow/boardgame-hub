# GDD — <Game Name>
Status: Draft | Version: | Owner: | Game ID:
## Identity
Chủ đề, đối tượng, số người, thời lượng, độ khó, asset rights.
## Scope
Local / Online / AI / history: có hoặc không; lý do.
## Objective & Components
Mục tiêu thắng; bảng ID, số lượng, dữ liệu, public/private.
## Setup
Thứ tự khởi tạo, RNG, người bắt đầu, tài nguyên.
## State & Turn
State fields, phase, decision type, transition, vòng tiếp theo.
## Action matrix
| Action | Actor/phase | Preconditions | State changes | Invalid cases |
|---|---|---|---|---|
## Scoring & Endgame
Công thức, thời điểm tính, trigger, lượt cuối, tie-break, deadlock, pass nếu có.
## Edge cases
Cạn tài nguyên, đầy giới hạn, không còn nước đi, đồng thời, bỏ cuộc; mô tả kết quả mong đợi.
## Online policy
Room size, host, ready, reconnect grace, TTL, timeout, forfeit, rematch, private view.
## UX & Theme
Layout desktop/mobile, token, VI/EN, How to Play, accessibility.
## Test plan
Given/When/Then cho từng action, invariant, seed, integration, E2E.
## Decisions
Ngày | quyết định | lý do | người duyệt. Không triển khai luật chưa chốt.
