# Cẩm nang phát triển game mới trong Boardgame Hub

> Quy trình chuẩn từ ý tưởng → demo → Preview → Production. Dùng cho game nguyên bản hoặc game có thiết kế/tài sản được phép sử dụng, tích hợp vào monorepo hiện tại thay vì tạo một ứng dụng độc lập. Framework V2 là nền tảng mặc định. Ngôn ngữ: TypeScript cho engine/frontend, Node.js + Socket.IO cho online.

## 0. Nguyên tắc mặc định

- Tách luật chơi khỏi giao diện, transport và lưu trữ; chỉ có **một engine** cho Local và Online.
- Tận dụng components, hooks, adapters, theme tokens và công cụ QA có sẵn; không xây lại hệ thống phòng.
- Typography của game mới phải kế thừa Inter và dùng token/class trong `apps/web/src/app/ui/typography.css`; xem [Design System](standards/02-design-system.md). Không tải font riêng từng game.
- Thiết kế dữ liệu, artwork, tên, nội dung riêng; ghi nguồn và quyền sử dụng asset. Không tái tạo nguyên một game/thẻ/asset thương mại khác.
- Local trước, Online sau. AI, tài khoản, xếp hạng và lịch sử chỉ triển khai khi nằm trong phạm vi; không mặc định phải có AI.
- Giữ ổn định ID game, URL cũ, room protocol, khóa lưu trữ và luật các game đã phát hành.
- Mọi thay đổi chạy trên nhánh Preview trước. Không trỏ môi trường kiểm thử vào phòng Production. Không công bố mode chưa hoạt động.
- Một giai đoạn chỉ được đánh dấu hoàn tất khi có bằng chứng kiểm thử; build thành công không đồng nghĩa game hoàn thành.

## 1. Chốt đặc tả (Game Design Document)

Tạo `docs/<game-id>.md` trước khi viết engine. Dùng mẫu ở cuối tài liệu. Xác định: tên/slug, số người, thời lượng, mục tiêu, thành phần, thiết lập ban đầu, lượt/phase, toàn bộ hành động hợp lệ, các giới hạn, trường hợp hết tài nguyên, đồng điểm, bế tắc, điều kiện kết thúc và xếp hạng. Với game nhiều vòng, ghi rõ khi nào vòng kết thúc và ai bắt đầu vòng tiếp.

Định rõ thông tin công khai/riêng tư; cơ chế ngẫu nhiên, bộ dữ liệu và quy tắc bảo toàn tài nguyên; Local/Online/AI nào thuộc scope. Chốt chính sách mất mạng, bỏ cuộc, chủ phòng, chơi lại, lịch sử và ngôn ngữ. Không âm thầm suy diễn nếu đặc tả không đủ; ghi rõ mọi quyết định mặc định để người duyệt kiểm tra.

**Gate:** GDD đủ để mô phỏng một trận trên giấy, gồm các trường hợp biên và bảng dữ liệu phiên bản đầu.

## 2. Khởi tạo workspace và nhánh

Yêu cầu Node.js 24 (repo quy định tối thiểu 22.13), npm, Git. Dùng tên game ID kebab-case duy nhất, ví dụ `harbor-guild` (tên ví dụ, không phải game đã phát hành).

```bash
git switch main
git pull --ff-only
git switch -c preview/harbor-guild
npm ci
node scripts/scaffold-game.mjs harbor-guild "Harbor Guild"
npm install
npm run build -w @boardgame-hub/game-core
npm test -w @boardgame-hub/harbor-guild
node --test scripts/scaffold-game.test.mjs
```

Scaffold tạo một workspace engine riêng trong `packages/<game-id>`, kèm mẫu contract và test; không tự chỉnh registry, UI hay online. Không ghi đè thư mục đã có. Commit cả lockfile sau khi thêm workspace/dependency. Đọc [hướng dẫn kỹ thuật scaffold](framework-developer.md) để biết chi tiết.

### Sơ đồ thư mục đề xuất

```text
packages/
  game-core/src/               # GameEngine, registry, RNG, types chung
  game-adapters/               # adapter, nối các engine vào framework
  <game-id>/
    src/index.ts               # engine chính / export contract
    src/data/                  # dữ liệu tĩnh có version nếu cần
    test/                      # luật, bất biến, mô phỏng
apps/
  web/src/app/
    App.tsx                    # hub, cover, route và game mapping
    games/<game-id>/            # màn hình, CSS riêng, asset gốc, i18n
    online/                    # lobby, connection, dispatch dùng chung
    ui/                        # primitives, MatchResults
    experience/                # timeline, âm thanh, history
  server/src/
    <game-id>-rooms.mjs         # adapter quản lý phòng riêng
    room-lifecycle.mjs         # lifecycle và persistence chung
    room-seat-socket.mjs       # giao thức socket dùng chung
    index.mjs                  # đăng ký namespace
  server/test/<game-id>-online.test.mjs
scripts/qa/<game-id>-demo.py    # smoke browser
docs/<game-id>.md              # đặc tả và quyết định triển khai
```

Một số game cũ có engine trong frontend (ví dụ Gemstone Dynasty dùng thư mục `astral-dominion`). Đây là tương thích lịch sử, không phải lý do sao chép cấu trúc riêng đó cho game mới. Ưu tiên package engine dùng chung.

## 3. Engine trước UI

Thực hiện hợp đồng `GameEngine<State, Action, View>` trong `packages/game-core/src/types.ts`:

| Hàm | Trách nhiệm |
|---|---|
| setup(players, rng) | Tạo state hợp lệ từ danh sách người chơi |
| decision(state) | Ai được quyết định: sequential, simultaneous, automatic, finished |
| isLegalAction(state, actor, action) | Xác thực actor, payload, phase, tài nguyên và giới hạn |
| applyAction(state, actor, action, rng) | Áp dụng hành động hợp lệ, trả state mới |
| viewFor(state, viewer) | Chiếu dữ liệu được phép xem, không gửi state đầy đủ |
| results(state) | Trả kết quả/rank/score theo điều kiện thắng |
| advance(state, rng) | Chỉ cần khi có phase tự động |

Engine không import React, Socket.IO, DOM, localStorage hoặc đồng hồ thực. Dùng RNG được inject, không phụ thuộc ngẫu nhiên toàn cục. State JSON-serializable, hành động nhỏ, payload chặt; không thay đổi state cũ. Luật thắng/mua/đổi/trả tài nguyên phải tính trong engine, không phải CSS hoặc UI. Khi dùng thẻ/vật phẩm, lưu dữ liệu có ID bền vững, kiểm tra số lượng, tính hợp lệ, trùng ID và cân bằng riêng. Không tự suy đoán dữ liệu thiếu.

**Unit tests tối thiểu:** setup, fixed seed, từng loại nước đi, lượt sai, payload hỏng, vượt giới hạn, tài nguyên cạn, phase trung gian, không còn nước đi, hòa, kết thúc và không lộ bí mật. Kiểm tra hành động bị từ chối không đổi state. Mô phỏng nhiều trận với seed cố định và giới hạn bước để phát hiện vòng lặp/bất biến; win rate là dữ liệu quan sát không phải chứng minh cân bằng.

**Gate:** Engine test xanh; có thể chơi một trận hoàn chỉnh mà không cần UI.

## 4. Local demo và tích hợp framework

- Đăng ký metadata một lần trong `packages/game-core/src/registry.ts`. Thêm test route vào `packages/game-core/test/registry.test.mjs`. Đừng đổi slug đã dùng hoặc tạo route trùng.
- Nếu adapter/controller cần, thêm engine dependency và adapter trong `packages/game-adapters`. Cập nhật các script prebuild/build cho package mới khi cần.
- Tích hợp cover, route, render mapping trong `apps/web/src/app/App.tsx`. Giữ nguyên route/cover của game khác.
- Setup: tên người chơi, số người, tùy chọn được chốt. Dùng shared component nếu phù hợp. Bàn chơi chỉ hiển thị hành động hợp lệ từ engine; thao tác local dùng `dispatchMatchAction` từ `online/matchController.ts`.
- Dùng `MatchResults` và các primitives UI có sẵn; game tự quản layout/thông tin đặc thù. Không có AI thì không hiển thị bot selector.
- Với game cần panel người chơi, xem collection, highlight hành động đã xác nhận, tiến độ trả tài nguyên, phân tích điểm hoặc fit board responsive, dùng [Shared Match Presentation](shared-match-presentation.md). Chỉ thêm adapter và theme riêng, không sao chép hook hoặc dialog của Gemstone.
- Tạo theme riêng scoped theo game, không sửa CSS global nếu không cần. Artwork nguyên bản, tối ưu WebP, alt/aria-label cần thiết. Tránh tên và chú thích dư trong bàn chơi.
- Tối ưu 390px và 1440px; thao tác chạm, cuộn, trạng thái đang chọn, modal, disabled/loading, keyboard, focus, giảm chuyển động. Hỗ trợ VI/EN nếu yêu cầu; kiểm tra ngôn ngữ không reset trận.
- Kiểm thử lượt đầu đến kết thúc, tiếp tục/chơi lại và reset. Game có bí mật trên một thiết bị cần thiết kế màn chuyển người chơi thay vì để lộ bài.

**Gate:** Local demo chạy trên desktop/mobile; không có lỗi console nghiêm trọng; hoàn thành được trận, mọi nút có tác dụng thật, không quảng cáo Online khi chưa có backend.

## 5. Online Multiplayer (nếu nằm trong scope)

### Thành phần tái sử dụng

| Thành phần | Vị trí / lý do |
|---|---|
| RoomEntry, WaitingRoom | `apps/web/src/app/online/` — nhập nickname/mã phòng, lobby, link mời, ready |
| useRoomConnection, roomConnection | cùng thư mục — kết nối, session, reconnect, stale messages |
| dispatchMatchAction | `online/matchController.ts` — phân biệt Local/Online |
| MatchResults | `apps/web/src/app/ui/MatchResults.tsx` — khung kết quả |
| PersistentSeatRooms | `apps/server/src/room-lifecycle.mjs` — ghế, TTL, clock, snapshot SQLite |
| registerSeatSocket | `apps/server/src/room-seat-socket.mjs` — namespace, create/join/ready/start/resume/action/rematch/leave |
| game-core | `packages/game-core/src/` — contract, ID, kết quả, RNG |

Tận dụng adapter thay vì biến mọi game thành cùng một kiểu lượt. Rail có phase đồng thời, Mosaic có điểm tự động; game mới mô tả bằng decision window phù hợp.

### Trình tự triển khai

1. Tạo module phòng phía server và namespace Socket.IO riêng; đăng ký trong `apps/server/src/index.mjs`. Dùng shared lifecycle nếu phù hợp; nếu lưu SQLite, schema/table riêng, migration tương thích với snapshot cũ, không xóa dữ liệu game khác.
2. Khai báo room policy (min/max, code length, public/private, grace, takeover). Host là người có quyền start/rematch; hệ thống kiểm tra ready và số ghế. Viết đặc tả host chuyển giao, mất mạng, đã rời phòng và hết hạn; không tự thêm bot.
3. Server là nguồn sự thật. Xác thực membership/token, actor, match ID, revision, phase, loại hành động; reject sai lượt/revision. Không tin điểm số, đồng hồ, kết quả ngẫu nhiên hay lượng tài nguyên do client gửi. Validate payload, giới hạn request và không broadcast future RNG/deck/hand/token bí mật.
4. Client xem projection `viewFor` riêng của ghế, chỉ nhận hành động hợp lệ cho người được phép đi. UI đợi server acknowledge/snapshot, không tự tính kết quả online. Mutation nhiều phần cần atomic nếu luật yêu cầu; tránh gửi lại nước đi mù quáng sau timeout.
5. Reuse RoomEntry/WaitingRoom và hook kết nối theo namespace. Cập nhật union Protocol và route canonical/invite. Test reload, session replacement, resume, socket mất kết nối, đồng bộ nhiều màn hình.
6. Tách endpoint Preview khỏi Production. Các host frontend khác nhau phải nằm chính xác trong `WEB_ORIGINS`, không mở CORS wildcard để chữa lỗi cấu hình. Mỗi môi trường dùng DB riêng với volume bền vững nếu persistence cần thiết. Dùng biến frontend `VITE_GAME_SERVER_URL` khi server chung đúng phiên bản; riêng Gemstone có `VITE_GEMSTONE_SERVER_URL` để bật mode độc lập. Biến VITE là cấu hình public, không chứa token hoặc secret.
7. Chỉ bật link Online khi backend tương ứng đã chạy, kiểm tra namespace và test phòng riêng. Vercel frontend và server Socket.IO là hai thành phần phát hành khác nhau; không coi frontend READY là bằng chứng server đã update.

### Chạy kiểm thử cô lập

```bash
npm ci
npm run build
# Terminal A
python3 -m http.server 4173 --bind 127.0.0.1 --directory apps/web/dist
# Terminal B (Node 24, DB thử nghiệm mới)
scratch=$(mktemp -d)
ROOM_DB_PATH="$scratch/rooms.sqlite" WEB_ORIGINS=http://localhost:4173 PORT=3001 \
  node apps/server/src/index.mjs
# Terminal C
curl --fail http://localhost:3001/health
node --test apps/server/test/<game-id>-online.test.mjs
```

Thay placeholder bằng ID thật. Với Gemstone đã có `scripts/qa/gemstone-online.py` kiểm tra hai browser context; cài Playwright trong virtualenv và Chromium phù hợp trước khi chạy. Khi test socket broadcast, đợi đúng match/revision thay vì chỉ nhận sự kiện đầu tiên sau lệnh. Không test trên DB đang chạy production.

**Gate:** 2–max clients độc lập; create/join, ready/start, nước đi hợp lệ/sai lượt, private view, reconnect, timeout/forfeit, rematch, server restart/persistence; client không thể gian lận. Kiểm thử cả desktop/mobile và ít nhất một phiên qua Internet với backend Preview thực trước khi bật Online Production.

## 6. AI, lịch sử, trải nghiệm (tùy scope)

- Nếu có AI: dùng BotPolicy chỉ nhận player-safe view; bot dùng cùng action validator với người thật; tái sử dụng worker pool có giới hạn thời gian/tài nguyên. Seed simulation, đo hợp lệ và stale-job rejection. Nếu bỏ AI, không tạo UI hoặc policy takeover tự động.
- Nếu có lịch sử: dùng primitives ở `apps/web/src/app/experience/`, version key, chỉ lưu field hiển thị, dedupe match ID, kiểm tra storage lỗi và không xóa lịch sử cũ. Lịch sử network chỉ khi thiết kế/auth/retention được chốt.
- Âm thanh/timeline là presentation: không thay đổi luật, deterministic timing, hủy timer đúng khi unmount/reconnect, reduced motion. Chỉ dùng asset âm thanh gốc/được phép.
- Cân bằng dữ liệu qua playtest và mô phỏng; ghi nhận tỷ lệ thắng, thời lượng, tỷ lệ kẹt; không tự động sửa luật để test xanh.

## 7. Bộ kiểm thử và Preview

Chạy tại repo root với lockfile đã commit:

```bash
npm ci
bash scripts/qa/framework-gate.sh fast
bash scripts/qa/framework-gate.sh simulations
```

Fast gate build toàn bộ, framework, adapters, SPL, Vitest frontend, server tests và scaffold. Simulations hiện gồm Rail/Mosaic; bổ sung test của game mới đúng script/package nếu có. Smoke browser nên chạy cả local và online (hai context độc lập) ở 390px/1440px, link mời, reload, score, private hand, overflow, disable state, các lỗi hiển thị/asset.

Mỗi game mới tạo workflow push cho nhánh Preview phù hợp, dùng Node 24, `npm ci`, checkout/setup-node pin commit, quyền tối thiểu `contents: read`, DB test riêng. Dùng workflow `.github/workflows/astral-demo.yml` làm ví dụ cho quy trình kiểm thử, không sao chép luật cụ thể của game.

Push branch → Vercel tạo Preview theo Git integration. Đối chiếu exact commit SHA, build status và Actions independently. Nếu Vercel bỏ qua commit chỉ thay test/tài liệu, ghi nhận commit frontend thực tế; không coi deployment cũ là build mới. Test trực tiếp UI Preview được người sở hữu cấp quyền; không tắt bảo vệ. Kiểm tra các game đang chạy trên production không bị ảnh hưởng.

**Gate:** CI xanh, Preview READY, các smoke/regression đạt, issue blocker được xử lý, backend Preview riêng nếu Online thuộc scope.

## 8. Production release

1. Xác nhận phạm vi và quyền phát hành, phiên bản Preview chính xác đã được duyệt, main hiện tại, deployment đang live, backend commit/schema; lưu SHA rollback. So sánh main/preview, kiểm tra file ngoài phạm vi và không ghi đè thay đổi concurrent.
2. Nếu Online thuộc release, triển khai backend tương thích trước khi bật frontend: backup DB, migration an toàn, volume, HTTPS/WSS, allowlist origin, health, restart/resume, namespace và phòng thử nghiệm riêng. Không dùng database test trên production; không deploy backend không được cấp quyền. Nếu backend chưa sẵn sàng thì chỉ phát hành Local, ghi rõ Online chưa mở.
3. Merge qua PR hoặc fast-forward có kiểm tra HEAD (nếu nhánh cho phép). Không force-push main, không bỏ qua branch protection. Git integration build Production bằng biến môi trường Production. Ưu tiên staged production và smoke trước khi gán domain nếu nền tảng cho phép; không promote mù quáng Preview.
4. Kiểm tra Vercel target production, READY, SHA đúng, domain/alias, thời gian build, runtime errors, app route và game card. Với frontend tĩnh, log server có thể trống: kiểm tra page/asset/console riêng.
5. Test smoke Production tối thiểu: hub, vào game, bắt đầu/chơi vài lượt/đóng trang; kiểm tra các game đã có. Nếu Online được bật, tạo một phòng private kiểm thử có kiểm soát trên backend thật (không đụng room người dùng).
6. Nếu lỗi blocker: rollback frontend về deployment trước và backend về phiên bản tương thích storage; không xóa bảng hoặc reset DB để chữa lỗi. Báo rõ rollback và xác nhận domain/health sau đó.
7. Lưu nghiệm thu trong docs: commit, URL, số test, scope đã release, giới hạn, lỗi chưa xử lý, điều kiện bật mode còn lại, kế hoạch bảo trì.

**Gate:** Production READY đúng commit, smoke hợp lệ, không còn blocker. Chỉ ghi Online hoàn thành khi đã kiểm thử kết nối thật. Không gộp chữ “đã triển khai” và “đã kiểm chứng” thành một.

## 9. Definition of Done (checklist)

- [ ] GDD, dữ liệu, tài sản original/được cấp phép, các quyết định luật được chốt.
- [ ] Workspace mới + registry + route + lockfile; không ảnh hưởng link cũ.
- [ ] Engine pure, action validation, kết thúc, hòa, test bất biến/seed.
- [ ] Local chạy đủ trận; desktop/mobile; ngôn ngữ/phạm vi đúng.
- [ ] Online (nếu yêu cầu): server authoritative, riêng tư, reconnect, host/ready, per-turn, restart, real clients; hoặc ghi rõ chưa bật.
- [ ] AI/history (nếu yêu cầu) được kiểm thử; tính năng không yêu cầu không thêm.
- [ ] Fast gate + simulations + browser smoke; không bỏ test để xanh.
- [ ] Preview đúng phiên bản, review thủ công, môi trường riêng.
- [ ] Production release đúng scope + smoke + rollback plan.
- [ ] README/docs cập nhật, không còn secret hoặc fixture trong commit.

## 10. Mẫu đặc tả có thể sao chép cho game tiếp theo

```markdown
# <Tên game> — GDD v1
- ID/slug:
- Số người, chế độ, thời lượng:
- Theme, ngôn ngữ, tài sản:
- Mục tiêu và điều kiện thắng:
- Thành phần / data table / version:
- Setup:
- Decision windows / phase:
- Hành động, điều kiện, chi phí, hiệu ứng:
- Giới hạn, hết tài nguyên, bế tắc:
- Kết thúc vòng/trận, tie-break/ranking:
- Hidden/public information:
- Chính sách Online (ready, reconnect, leave, rematch):
- AI (có/không; độ khó nếu có):
- Lịch sử (có/không):
- Mobile, accessibility:
- Edge cases / acceptance tests:
- Release scope, Preview endpoint, Production endpoint:
- Quyết định chưa chốt:
```

## 11. Khi làm game mới lần sau

Bắt đầu bằng việc đọc tài liệu này, [framework-developer.md](framework-developer.md), registry, GameEngine contract và các components dùng chung. Dùng game có cơ chế phòng tương tự làm tham chiếu kiến trúc, **không sao chép luật, asset hoặc nội dung của game khác**. Giữ log tiến độ theo các gate 1–8; chỉ hỏi chủ dự án khi thiếu quyết định ảnh hưởng đến luật, scope, quyền hoặc chi phí.

### Tài liệu liên quan
- [Framework roadmap](framework-roadmap.md)
- [Shared UI](framework-phase3.md)
- [Room lifecycle](framework-phase4.md)
- [Connection và dispatch](framework-phase5.md)
- [AI worker](framework-phase6.md)
- [Timeline và history](framework-phase7.md)
- [Release checklist](framework-release.md)
- [Gemstone Dynasty – lịch sử triển khai](astral-dominion.md)

## 12. Nhật ký hoàn thành game — Gemstone Dynasty (2026-12-31)

Game đầu tiên được hoàn thiện thêm trên baseline Framework V2: **Gemstone Dynasty** đã đóng phạm vi phát triển và chuyển sang bảo trì. Mốc frontend Production/Preview: `57b0a28fca71f070e2d4310d428aa46ae46af3b0`, cả hai READY tại thời điểm ghi nhận. Báo cáo chi tiết, thông số chốt, bằng chứng release trước đây, giới hạn vận hành và rollback: [Gemstone Dynasty — Completion & Production](astral-dominion.md).

Bài học áp dụng cho game mới:

1. Chốt GDD, dữ liệu và tên màu/ID trước khi triển khai; nguồn JSON là source of truth, không suy diễn từ ảnh. Giữ engine pure và cùng một engine cho local/server.
2. Tái sử dụng chính sách phòng, reconnect, worker bot, typography, lobby, i18n, activity, board fit và kết quả thay vì sao chép toàn bộ UI/luật của Gemstone. Legacy `astral-dominion` không phải scaffold chuẩn.
3. Tách trạng thái gameplay đã xác nhận khỏi animation; kết quả sử dụng modal chung, giữ board cuối trận để View board hoạt động đúng. Game quyết định thời lượng và ranking.
4. Đảm bảo README, GDD, How to Play và release note phản ánh bản đã phát hành, ghi chính xác commit, frontend/backend, phạm vi hỗ trợ, giới hạn và những gì chưa kiểm chứng.
5. Phân biệt **hoàn thành code / phát hành / nghiệm thu**: user đóng scope Gemstone, không đồng nghĩa mọi QA trên bản cuối đều xanh. Chưa chạy lại QA toàn bộ sau các thay đổi cuối; ghi rõ thay vì đánh dấu đạt mọi gate. Chỉ thực hiện kiểm thử mới khi chủ dự án yêu cầu theo workflow hiện tại.
6. Chỉ bắt đầu game mới trên preview riêng với backend phù hợp; không trộn feature chưa duyệt vào Production. Tài liệu project mới có thể tham khảo cấu trúc này nhưng không sao chép dữ liệu, thiết kế đặc thù hay asset game khác.
