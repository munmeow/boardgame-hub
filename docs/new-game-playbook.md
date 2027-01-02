# Cẩm nang phát triển game mới trong Boardgame Hub · v3.0

Cập nhật: 2027-01-02 · Quy trình áp dụng cho game mới và từng đợt thay đổi lớn. Không tự áp dụng ngược để sửa luật/game đã phát hành.

> Quy trình chuẩn từ ý tưởng → demo → Preview → Production. Dùng cho game nguyên bản hoặc game có thiết kế/tài sản được phép sử dụng, tích hợp vào monorepo hiện tại thay vì tạo một ứng dụng độc lập. Framework V5 là nền tảng mặc định. Đọc [đặc tả component](standards/06-shared-components.md) và [quy trình chuẩn](standards/07-new-game-workflow.md). Ngôn ngữ: TypeScript cho engine/frontend, Node.js + Socket.IO cho online.

## 0. Nguyên tắc mặc định

- Tách luật chơi khỏi giao diện, transport và lưu trữ; chỉ có **một engine** cho Local và Online.
- Tận dụng components, hooks, adapters, theme tokens và công cụ QA có sẵn; không xây lại hệ thống phòng. Mọi game Online phải đăng ký `docs/framework-compliance.json`, sử dụng `lobbyPolicyFor`, `LobbyReadyLeave`, `LobbyStartButton` (và `LobbyBotControls` khi phù hợp); server dùng `lobbyReadiness` qua lifecycle chung. Không sao chép logic Ready/Start; ghi rõ ngoại lệ. CI `Framework Compliance` kiểm tra trên Main và pull request.
- Typography của game mới phải kế thừa Inter và dùng token/class trong `apps/web/src/app/ui/typography.css`; xem [Design System](standards/02-design-system.md). Không tải font riêng từng game.
- Thiết kế dữ liệu, artwork, tên, nội dung riêng; ghi nguồn và quyền sử dụng asset. Không tái tạo nguyên một game/thẻ/asset thương mại khác.
- Engine trước, giao diện và mode sau. Nếu có cả Local/Online thì Local thường là demo đầu tiên; nếu chủ dự án chốt Online-only, bỏ qua Local UI và tiến thẳng tới headless engine + demo nhiều client cô lập. Không tự tạo mode ngoài phạm vi.
- Mặc định không giới hạn thời gian lượt/trận. Có timer bắt buộc trong cơ chế game (ví dụ phase đêm) hoặc tùy chọn phòng chỉ khi đặc tả được duyệt; ghi rõ loại timer và không nhầm với giới hạn thời gian lượt.
- Hỗ trợ EN/VI, font chung, How to Play trước trận. Không mặc định thêm AI, spectator, replay, lịch sử trận, tài khoản hoặc xếp hạng. Snapshot phục hồi ván/phòng được xác định riêng với lịch sử. Bot thay người mất kết nối là một policy riêng, phải được duyệt.
- Giữ ổn định ID game, URL cũ, khóa lưu trữ và luật các game đã phát hành. Chỉ thay đổi room protocol bằng đợt migration phối hợp frontend/backend được duyệt.
- Mọi thay đổi chạy trên nhánh Preview trước. Không trỏ môi trường kiểm thử vào phòng Production. Không công bố mode chưa hoạt động.
- Mặc định phiên làm việc là **triển khai code/tài liệu**, chỉ chạy kiểm thử thủ công, benchmark, smoke hoặc E2E khi chủ dự án yêu cầu; không tự thay đổi gate CI, không xóa test hay tắt bảo vệ để có trạng thái xanh. Build/deploy tự động là hoạt động pipeline, không phải bằng chứng đã nghiệm thu. Các gate nghiệm thu vẫn cần chứng cứ thực tế hoặc ngoại lệ được duyệt, không suy ra từ code review.
- Chỉ hỏi khi thiếu quyết định ảnh hưởng luật, phạm vi, bảo mật, quyền, chi phí hoặc phát hành; với lựa chọn kỹ thuật ít rủi ro có thể tiếp tục, ghi quyết định và lý do. Không vòng lặp tối ưu AI/game đã hoàn thành nếu không được yêu cầu.

### 0.1 Bản đồ triển khai — nguồn sự thật cho tiến độ

| Giai đoạn | Đầu ra bắt buộc | Điều kiện chuyển giai đoạn |
|---|---|---|
| 1 · Product/GDD | Scope, luật và quyết định, dữ liệu/tài sản | Chủ dự án chốt luật ảnh hưởng gameplay |
| 2 · Scaffold | Nhánh riêng, engine workspace, ID, lockfile, bộ tài liệu | Cấu trúc sẵn sàng; không tích hợp nhầm game khác |
| 3 · Engine | Contract, data validator, projection, test cases | Có code mô phỏng đủ trận; QA được đánh giá riêng |
| 4 · Demo UX | Hub/overview/how-to-play, lobby phù hợp mode, gameplay, kết quả, song ngữ | Local hoặc Online-only demo đúng scope; không quảng cáo mode chưa chạy |
| 5 · Online (nếu có) | Namespace, authoritative room, isolated endpoint, security/reconnect | Backend Preview có phiên bản tương thích; luồng thật được nghiệm thu khi yêu cầu |
| 6 · Experience | Motion/audio, AI nếu được duyệt, responsive/UX, chính sách lưu snapshot | Scope trải nghiệm đã code; không tự mở rộng |
| 7 · QA/Preview | Evidence matrix, CI/build, frontend/backend SHA, review, test khi được yêu cầu | Gate release có đủ evidence hoặc ngoại lệ được duyệt |
| 8 · Production | Release được duyệt, compatible SHAs, rollback, release note | Deploy đúng target và phiên bản; ghi rõ smoke đã chạy hay chưa |
| 9 · Handover | Báo cáo hoàn thành phạm vi, backlog, tài liệu cập nhật | Chủ dự án đóng scope; chuyển maintenance, ghi trạng thái QA độc lập |

Mỗi giai đoạn theo dõi ba chiều độc lập:
- **Code:** NOT_STARTED / IN_PROGRESS / IMPLEMENTED / BLOCKED / N/A.
- **Deployment:** NOT_DEPLOYED / BUILDING / READY / FAILED / STALE / N/A; READY có SHA và môi trường cụ thể. STALE là bản live/ready cũ hơn phiên bản cần phát hành (hoặc không tương thích).
- **QA:** NOT_RUN / PASS / FAIL / DEFERRED / N/A; PASS chỉ cho scenario + đúng SHA/môi trường đã kiểm tra. DEFERRED cần ghi người quyết định và rủi ro còn lại.

"Demo complete" là phạm vi demo đã triển khai; "released" là đã phát hành được xác minh; "verified" là đã nghiệm thu theo evidence; "maintenance" là đã đóng phạm vi phát triển. Không gộp các nhãn này thành một phần trăm ước tính.

### 0.2 Bộ tài liệu chuẩn cho mỗi game

| File | Tạo/cập nhật khi | Nguồn nội dung |
|---|---|---|
| `docs/<game-id>.md` | Bắt đầu và mọi quyết định thay đổi luật/scope | [GDD template](templates/game-design-document.md) |
| `docs/<game-id>-progress.md` | Từ lúc scaffold, mỗi đợt code/deploy/QA/handover | [Development progress template](templates/development-progress.md) |
| `docs/<game-id>-how-to-play.md` | Sau chốt luật, đồng bộ mỗi thay đổi luật/hướng dẫn | [How to Play template](templates/how-to-play.md), GDD và engine |
| `docs/<game-id>-test-release.md` | Lúc có test plan; ghi evidence sau từng lần kiểm thử/deploy | [Test & Release template](templates/test-release.md) |
| `docs/<game-id>-assets.md` (bắt buộc với game mới V5.1) | Khi artwork/audio/dữ liệu nhiều hoặc cần bảng quyền riêng | Asset ID, path, người tạo/nguồn, giấy phép/quyền, ngày, hạn chế |
| README + handbook/framework (khi thay đổi chung) | Khi release/handover hoặc bổ sung primitive có thể reuse | Link docs game, status, hướng dẫn API; không lấy case study làm luật toàn hệ thống |

Game mới V5.1 có asset manifest riêng ngay cả khi chưa có asset; ghi N/A và lý do nếu phù hợp. Với game legacy có thể giữ thông tin asset trong GDD. Với dự án legacy có thể giữ tên file được dùng ổn định (như `astral-dominion.md`), dùng link rõ ràng, không đổi slug chỉ để khớp mẫu. GDD là quyết định luật đã duyệt; engine/data là triển khai hiện tại; How to Play là bản hướng dẫn người chơi từ hai nguồn đó; progress là trạng thái mới nhất; test-release là bằng chứng theo từng phiên bản. Khi mâu thuẫn, ghi sai lệch, xác nhận luật và cập nhật cùng đợt thay đổi — không tự chỉnh luật theo tài liệu cũ. Tài liệu lịch sử không bị viết lại thành kết quả test mới.

## 1. Chốt đặc tả (Game Design Document)

Tạo `docs/<game-id>.md` trước khi viết engine từ [mẫu GDD](templates/game-design-document.md). Tạo hồ sơ progress và test plan theo mục 0.2. Xác định: tên/slug, số người, thời lượng, mục tiêu, thành phần, thiết lập ban đầu, lượt/phase, toàn bộ hành động hợp lệ, các giới hạn, trường hợp hết tài nguyên, đồng điểm, bế tắc, điều kiện kết thúc và xếp hạng. Với game nhiều vòng, ghi rõ khi nào vòng kết thúc và ai bắt đầu vòng tiếp.

Định rõ thông tin công khai/riêng tư; cơ chế ngẫu nhiên, bộ dữ liệu và quy tắc bảo toàn tài nguyên; Local/Online/AI nào thuộc scope. Chốt chính sách mất mạng, bỏ cuộc, host transfer, chơi lại, lưu snapshot vs lịch sử, bot takeover (nếu có), ngôn ngữ và các timer tương ứng. Với pha bí mật, chốt thứ tự, điều kiện bắt đầu/kết thúc, timeout, pause/resume và dữ liệu công khai/riêng trước khi code. Không âm thầm suy diễn nếu đặc tả không đủ; ghi rõ mọi quyết định mặc định để người duyệt kiểm tra.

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
```

Các lệnh kiểm thử scaffold/engine nằm ở giai đoạn 7; không tự chạy khi yêu cầu chỉ code. Scaffold tạo một workspace engine riêng trong `packages/<game-id>`, kèm mẫu contract, test, manifest draft và năm tài liệu nháp; không tự khai báo route hay chỉnh registry, UI hoặc online. Theo gate V5.1, trước khi tích hợp registry chuyển bộ tài liệu nháp về đường dẫn chuẩn tại §0.2 (bao gồm assets cho game mới), đặt manifest status `integrated`, khai báo đúng scope Local/Online/AI. Chỉ đặt `releaseApproved: true` sau khi chủ dự án duyệt đưa game vào main; PR vào main và push main kiểm tra flag này. Không ghi đè thư mục đã có. Commit cả lockfile sau khi thêm workspace/dependency. Đọc [hướng dẫn kỹ thuật scaffold](framework-developer.md) để biết chi tiết.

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
docs/<game-id>-progress.md     # tiến độ code/deploy/QA, next step
docs/<game-id>-how-to-play.md  # hướng dẫn VI/EN
docs/<game-id>-test-release.md # evidence, release, rollback
```

Đọc các file standards/templates trên main hiện hành trước khi tạo nhánh. Dùng `git diff`/compare để xem main và Preview có phân kỳ; trước khi đồng bộ framework, bảo toàn file/scope của game khác và mọi commit độc lập. Không merge nhánh game đang phát triển vào Production khi chưa được duyệt. Khi đổi shared component, ghi API opt-in/backward compatibility và file consumer bị ảnh hưởng.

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

**Gate:** Code engine đủ các decision windows và case test; nghiệm thu engine chỉ PASS khi chạy test xanh và hoàn thành được trận headless. Nếu chưa được yêu cầu chạy test, đánh dấu IMPLEMENTED/NOT_RUN, không giả lập gate PASS.

## 4. Demo UI và tích hợp framework (Local hoặc Online-only)

- Đăng ký metadata một lần trong `packages/game-core/src/registry.ts`. Thêm test route vào `packages/game-core/test/registry.test.mjs`. Đừng đổi slug đã dùng hoặc tạo route trùng.
- Nếu adapter/controller cần, thêm engine dependency và adapter trong `packages/game-adapters`. Cập nhật các script prebuild/build cho package mới khi cần.
- Tích hợp cover, route, render mapping trong `apps/web/src/app/App.tsx`. Giữ nguyên route/cover của game khác; `localRoute`/nút Local phải vắng mặt nếu Online-only. Chỉ đăng ký game trên nhánh phát triển; không làm hiện game chưa phát hành ở Production.
- Setup: tên người chơi, số người, tùy chọn được chốt. Local dùng `SharedLobby` khi phù hợp; Online-only dùng RoomEntry/WaitingRoom và demo nhiều client ở §5, không thêm Local chỉ để làm demo. Bàn chơi chỉ hiển thị hành động hợp lệ từ engine; thao tác Local dùng `dispatchMatchAction` từ `online/matchController.ts`.
- Dùng `MatchResults` / `ResultHeading` / `Standings` / `ResultsActions`, tùy chọn `overlay modal` khi cần: giữ board cuối trận để View board hoạt động; ranking từ engine/server, không tính trong UI. Không có AI thì không hiển thị bot selector. Game tự quản layout/thông tin đặc thù.
- Với game cần panel người chơi, xem collection, highlight hành động đã xác nhận, tiến độ trả tài nguyên, phân tích điểm hoặc fit board responsive, dùng [Shared Match Presentation](shared-match-presentation.md). Chỉ thêm adapter và theme riêng, không sao chép hook hoặc dialog của Gemstone.
- Tạo theme riêng scoped theo game, không sửa CSS global nếu không cần. Artwork nguyên bản, tối ưu WebP, alt/aria-label cần thiết. Tránh tên và chú thích dư trong bàn chơi.
- How to Play phải hiện ngoài bàn và trước tạo trận, cùng format với Hub; dùng nội dung VI/EN và component hướng dẫn có sẵn nếu phù hợp (`LibraryGameGuides.tsx`, `libraryGuideContent.ts`), mở rộng dạng opt-in nếu game khác cần. Không chép minh họa Gemstone/Mosaic. Ghi phiên bản luật trong tài liệu, rà soát hướng dẫn sau thay đổi engine/luật.
- Tối ưu 390px và 1440px; thêm mobile landscape và viewport thấp nếu một màn hình là yêu cầu. Tận dụng chiều rộng, cuộn nội bộ khi không đủ chỗ; không ép 100dvh làm mất thao tác hay thông tin. Giữ header/lobby nhất quán, tránh layout shift; bỏ chú thích lặp không có giá trị. Thao tác chạm, cuộn, trạng thái đang chọn, modal, disabled/loading, keyboard, focus, giảm chuyển động. Hỗ trợ VI/EN nếu yêu cầu; kiểm tra ngôn ngữ không reset trận.
- Chuẩn bị kịch bản lượt đầu đến kết thúc, tiếp tục/chơi lại và reset để dùng khi được yêu cầu QA. Game Local có bí mật trên một thiết bị cần màn chuyển người chơi thay vì để lộ bài. Online-only kiểm tra projection/phòng thật, không dùng hot-seat thay thế bằng chứng nhiều client.

**Gate:** Demo code đúng mode. Nghiệm thu: Local (nếu scope) chạy đủ trận trên desktop/mobile; Online-only dùng gate §5. Mọi nút có tác dụng thật, không công bố Online chưa có backend. Chưa chạy smoke thì ghi NOT_RUN.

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
2. Khai báo room policy (min/max, code length, public/private, grace, takeover). Host là người có quyền start/rematch; hệ thống kiểm tra ready và số ghế. Turn time mặc định Unlimited; phase clock theo luật riêng có server-authoritative deadline/remaining time, pause và resume theo GDD. Viết đặc tả host chuyển giao, mất mạng, đã rời phòng và hết hạn; không tự thêm bot.
3. Server là nguồn sự thật. Xác thực membership/token, actor, match ID, revision, phase, loại hành động; reject sai lượt/revision. Không tin điểm số, đồng hồ, kết quả ngẫu nhiên hay lượng tài nguyên do client gửi. Validate payload, giới hạn request và không broadcast future RNG/deck/hand/token bí mật.
4. Client xem projection `viewFor` riêng của ghế, chỉ nhận hành động hợp lệ cho người được phép đi. UI đợi server acknowledge/snapshot, không tự tính kết quả online. Mutation nhiều phần cần atomic nếu luật yêu cầu; tránh gửi lại nước đi mù quáng sau timeout.
5. Reuse RoomEntry/WaitingRoom và hook kết nối theo namespace. Đăng ký onlineConfig.protocol và route canonical/invite trong registry. Chuẩn bị test reload, session replacement, resume, socket mất kết nối, đồng bộ nhiều màn hình. Không để delay animation/timer client điều khiển authoritative game clock. Bot job phải kiểm tra match/revision/ghế sau khi tính xong.
   Với game có thông tin ẩn, kiểm tra cả broadcast, ack, event name/tần suất, private revision, log/chat, DOM và narrator không tiết lộ vai trò/hand/động tác bí mật trái luật; chỉ công bố thông tin được duyệt trong phase kết quả.
6. Tách endpoint Preview khỏi Production. Các host frontend khác nhau phải nằm chính xác trong `WEB_ORIGINS`, không mở CORS wildcard để chữa lỗi cấu hình. Mỗi môi trường dùng DB riêng với volume bền vững nếu persistence cần thiết. Dùng biến frontend `VITE_GAME_SERVER_URL` khi server chung đúng phiên bản; riêng Gemstone có `VITE_GEMSTONE_SERVER_URL` để bật mode độc lập. Biến VITE là cấu hình public, không chứa token hoặc secret.
7. Chỉ bật link Online khi backend tương ứng đã chạy và endpoint/namespace được cấu hình đúng. Vercel frontend và Render Socket.IO là hai thành phần phát hành khác nhau. Trước khi báo demo online READY, ghi frontend SHA/deployment, backend live SHA/namespace, origin và DB cô lập; CI PASS không chứng minh Vercel đã deploy commit đầu nhánh. Nếu Vercel không có record đúng SHA, đánh dấu STALE/NOT_DEPLOYED và báo blocker. Không chuyển build Preview sang endpoint Production để lách lỗi. Render Free có thể sleep/cold start; tự reconnect có thông báo hợp lý, không tự nâng gói hoặc restart server đang dùng.

### Chạy kiểm thử cô lập (khi được yêu cầu)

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

**Gate QA:** Min–max clients độc lập theo GDD (ví dụ 2–4 hoặc 3–10); create/join, ready/start, nước đi hợp lệ/sai lượt, private view, reconnect, timeout/forfeit, rematch, server restart/persistence; client không thể gian lận. Kiểm thử cả desktop/mobile và ít nhất một phiên qua Internet với backend Preview thực trước khi bật Online Production.

## 6. Trải nghiệm, AI và lưu trữ (tùy scope)

- Nếu có AI: dùng BotPolicy chỉ nhận player-safe view; bot dùng cùng action validator với người thật; tái sử dụng worker pool có giới hạn thời gian/tài nguyên. Seed simulation, đo hợp lệ và stale-job rejection. Nếu bỏ AI, không tạo UI hoặc policy takeover tự động; nếu chỉ duyệt bot takeover thì không thêm lobby bot ngoài phạm vi.
- Nếu có lưu snapshot active match/room để reload/reconnect, ghi chính sách phục hồi/TTL/version và giới hạn lưu trữ; đây không phải archives hay history. Không lưu lịch sử trận mặc định.
- **V5.5 — Local recovery là capability opt-in theo GDD**, không suy ra từ localRoute. Nếu được duyệt: tái sử dụng `experience/localSnapshot.ts`, `useLocalRecovery`, `ui/LocalRecoveryNotice.tsx` và notice slot có sẵn. Game sở hữu codec/version/key, invariant, state, commit/discard và retention; lưu kết quả engine đã xác nhận trước animation, không replay RNG. Có thể giữ snapshot cuối nếu GDD duyệt, không tạo kho history. Không ghi/xóa khi đọc lỗi; thông báo invalid/unavailable/write/clear không chặn lượt/bot. Reset có xác nhận bằng CommonDialog/ConfirmButton. Không thêm ResumeRooms Local, autosave đa tab/đồng bộ cloud/telemetry.
- Với game có pha bí mật cùng thiết bị: chốt memory-only hay persistence được duyệt riêng; mặc định không lưu role, hidden actions, ballots, private view. Handoff trung lập, xác nhận đúng ghế, revoke khi hide/blur/pagehide/hidden/Escape và khi chuyển ghế/thoát, giữ acknowledgement cùng ghế, unmount DOM riêng tư; không đưa thông tin bí mật vào public log, narrator hoặc URL. UI privacy không chống developer tools/screenshot. Không copy gate Moon nếu chưa có nhu cầu và scope tương ứng.
- Xem [V5.5 final capability matrix](framework-v55-local-recovery-audit.md#v555--closure-and-new-game-contract-2027-01-03) cho chính sách sáu game đang phát hành. Không bắt buộc game mới lưu trận chỉ để đạt compliance.
- Nếu có lịch sử: dùng primitives ở `apps/web/src/app/experience/`, version key, chỉ lưu field hiển thị, dedupe match ID, kiểm tra storage lỗi và không xóa lịch sử cũ. Lịch sử network chỉ khi thiết kế/auth/retention được chốt.
- Âm thanh/timeline là presentation: không thay đổi luật, deterministic timing, hủy timer đúng khi unmount/reconnect, reduced motion; dùng MatchPreferences và gesture unlock. Ưu tiên BoardMotion/ConfirmedActivity/TurnNotice đã có, không đọc bí mật hoặc phát lại hành động cũ. Công bố thắng không trì hoãn authoritative kết quả/luật; hiệu ứng cuối và native/shared modal theo theme game. Chỉ dùng asset âm thanh gốc/được phép.
- Activity log công khai, ngắn và không ghi thông tin ẩn; không lưu archives khi scope không có.
- Cân bằng dữ liệu qua playtest và mô phỏng; ghi nhận tỷ lệ thắng, thời lượng, tỷ lệ kẹt; không tự động sửa luật để test xanh.

## 7. Bộ kiểm thử và Preview

Khi có yêu cầu kiểm thử, chạy tại repo root với lockfile đã commit. Phân tách test engine, integration, simulation, browser và Production smoke. Code-only/docs-only không tự chạy các đợt kiểm thử này; CI được phép chạy theo cấu hình hiện hữu, ghi kết quả thật nếu có.

```bash
npm ci
bash scripts/qa/framework-gate.sh fast
bash scripts/qa/framework-gate.sh simulations
```

Fast gate build toàn bộ, framework, adapters, SPL, Vitest frontend, server tests và scaffold. Khi kiểm tra game mới độc lập, chạy `npm test -w @boardgame-hub/<game-id>` và `node --test scripts/scaffold-game.test.mjs` theo phạm vi, cập nhật evidence. Không sửa kỳ vọng test để che lỗi logic; khi luật/hiển thị đã thay đổi hợp lệ thì cập nhật test tương ứng. Simulations hiện gồm Rail/Mosaic; bổ sung test của game mới đúng script/package nếu có. Smoke browser chạy các mode được duyệt (Online dùng ít nhất số client tối thiểu theo GDD) ở 390px/1440px và hướng ngang nếu phù hợp, link mời, reload, score, private hand, overflow, disable state, các lỗi hiển thị/asset.

Mỗi game mới tạo workflow push cho nhánh Preview phù hợp, dùng Node 24, `npm ci`, checkout/setup-node pin commit, quyền tối thiểu `contents: read`, DB test riêng. Dùng workflow `.github/workflows/astral-demo.yml` làm ví dụ cho quy trình kiểm thử, không sao chép luật cụ thể của game.

Push branch → Vercel tạo Preview theo Git integration. Đối chiếu exact commit SHA, build status và Actions independently. Nếu Vercel bỏ qua commit chỉ thay test/tài liệu, ghi nhận commit frontend thực tế; không coi deployment cũ là build mới. Test trực tiếp UI Preview được người sở hữu cấp quyền; không tắt bảo vệ. Kiểm tra các game đang chạy trên production không bị ảnh hưởng.

**Gate phát hành Preview đã nghiệm thu:** CI xanh, Preview READY đúng SHA, các smoke/regression đạt theo evidence, issue blocker được xử lý, backend Preview riêng nếu Online thuộc scope. Nếu chủ dự án chỉ yêu cầu code/deploy và chưa yêu cầu QA, báo trạng thái code/READY độc lập và QA NOT_RUN/DEFERRED; không nói đã nghiệm thu. Không tự đánh dấu các mục chưa chạy là PASS.

## 8. Production release

1. Xác nhận phạm vi và quyền phát hành, phiên bản Preview chính xác đã được duyệt, main hiện tại, deployment đang live, backend commit/schema; lưu SHA rollback. So sánh main/preview, kiểm tra file ngoài phạm vi và không ghi đè thay đổi concurrent.
2. Nếu Online thuộc release, triển khai backend tương thích trước khi bật frontend: backup DB, migration an toàn, volume, HTTPS/WSS, allowlist origin, health, restart/resume, namespace và phòng thử nghiệm riêng. Không dùng database test trên production; không deploy backend không được cấp quyền. Nếu backend chưa sẵn sàng thì chỉ phát hành Local nếu Local được duyệt và hoạt động; Online-only dừng trước phát hành, không tự bổ sung Local hoặc công bố online giả.
3. Merge qua PR hoặc fast-forward có kiểm tra HEAD (nếu nhánh cho phép). Không force-push main, không bỏ qua branch protection. Git integration build Production bằng biến môi trường Production. Ưu tiên staged production và smoke trước khi gán domain nếu nền tảng cho phép; không promote mù quáng Preview.
4. Kiểm tra Vercel target production, READY, SHA đúng, domain/alias, thời gian build, runtime errors, app route và game card. Với frontend tĩnh, log server có thể trống: kiểm tra page/asset/console riêng.
5. Khi được yêu cầu/duyệt nghiệm thu, test smoke Production tối thiểu: hub, vào game, bắt đầu/chơi vài lượt/đóng trang; kiểm tra các game đã có. Nếu Online được bật, tạo một phòng private kiểm thử có kiểm soát trên backend thật (không đụng room người dùng).
6. Nếu lỗi blocker: rollback frontend về deployment trước và backend về phiên bản tương thích storage; không xóa bảng hoặc reset DB để chữa lỗi. Báo rõ rollback và xác nhận domain/health sau đó.
7. Lưu nghiệm thu trong docs: commit, URL, số test, scope đã release, giới hạn, lỗi chưa xử lý, điều kiện bật mode còn lại, kế hoạch bảo trì.

**Gate nghiệm thu Production:** Production READY đúng commit, smoke hợp lệ, không còn blocker. Chỉ ghi Online VERIFIED khi đã kiểm thử kết nối thật. Nếu chủ dự án yêu cầu phát hành trước QA, ghi rõ ngoại lệ, version, phạm vi, rủi ro và trạng thái DEFERRED/NOT_RUN; không gộp “đã triển khai” và “đã kiểm chứng”.

## 9. Handover và Definition of Done (checklist)

- [ ] GDD, dữ liệu, tài sản original/được cấp phép, các quyết định luật được chốt.
- [ ] Workspace mới + registry + route + lockfile; không ảnh hưởng link cũ.
- [ ] Engine pure, action validation, kết thúc, hòa, test bất biến/seed.
- [ ] Local chạy đủ trận nếu scope có Local; nếu Online-only ghi N/A và dùng E2E nhiều client; desktop/mobile; EN/VI và How to Play ngoài bàn.
- [ ] Online (nếu yêu cầu): server authoritative, riêng tư, reconnect, host/ready, per-turn, restart, real clients; hoặc ghi rõ chưa bật.
- [ ] AI/history (nếu yêu cầu) được kiểm thử; tính năng không yêu cầu không thêm.
- [ ] Nếu GDD duyệt Local recovery/handoff: ca reload đúng phase, invalid/legacy, storage blocked, explicit discard, stale actions, privacy chuyển ghế; ghi N/A hoặc DEFERRED có lý do nếu ngoài scope/chưa được yêu cầu. Không đánh dấu PASS từ browser smoke Online.
- [ ] Fast gate + simulations + browser smoke; không bỏ test để xanh.
- [ ] Preview đúng phiên bản, review thủ công, môi trường riêng.
- [ ] Production release đúng scope + smoke + rollback plan.
- [ ] README/docs cập nhật, không còn secret hoặc fixture trong commit.

**Chốt phạm vi:** khi chủ dự án xác nhận hoàn thành, cập nhật GDD/progress/test-release, README, ghi baseline SHA trước commit docs, link deploy/lịch sử evidence, mục NOT_RUN/DEFERRED/FAIL và backlog bảo trì. Đánh dấu scope CLOSED/MAINTENANCE độc lập với trạng thái nghiệm thu ở §0.1. Chỉ mở lại khi bug/yêu cầu được xác nhận. Không merge game tiếp theo để làm đẹp tiến độ.

**Khi thay đổi tài liệu:** ghi ngày, phiên bản, nguồn xác nhận và cross-link; tránh lặp cả GDD vào playbook. Bổ sung nguyên tắc dùng lại ở playbook/handbook khi có bài học chung; mô tả số liệu cụ thể và QA ở tài liệu game. Sửa các đoạn cũ mâu thuẫn thay vì chỉ chồng thêm ghi chú. Giữ bằng chứng lịch sử và đánh dấu rõ tính lịch sử; không chỉnh tài liệu để giả vờ đã chạy test. Docs-only không sửa code/DB/server; nếu pipeline tự build, không gọi build READY là proof gameplay.

## 10. Mẫu đặc tả có thể sao chép cho game tiếp theo

Mẫu rút gọn dưới đây để chốt nhanh; sử dụng các file mẫu đầy đủ tại §0.2 khi lưu vào repository.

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
- AI (có/không; lobby bot/takeover; độ khó nếu có):
- Turn time (mặc định unlimited); phase clock:
- Lịch sử/spectator/replay (có/không); snapshot phục hồi:
- Art/audio/data provenance:
- Mobile, accessibility:
- Edge cases / acceptance tests:
- Release scope, Preview endpoint, Production endpoint:
- Quyết định chưa chốt:
```

## 11. Khi làm game mới lần sau

Bắt đầu bằng việc đọc tài liệu này, [framework-developer.md](framework-developer.md), registry, GameEngine contract và các components dùng chung. Dùng game có cơ chế phòng tương tự làm tham chiếu kiến trúc, **không sao chép luật, asset hoặc nội dung của game khác**. Giữ log tiến độ theo các giai đoạn 1–9 và ba trạng thái code/deploy/QA; đọc baseline docs mới nhất trước khi tiếp tục một nhánh Preview đã phân kỳ; chỉ hỏi chủ dự án khi thiếu quyết định ảnh hưởng đến luật, scope, quyền hoặc chi phí.

### Tài liệu liên quan
- [Framework roadmap](framework-roadmap.md)
- [Shared UI](framework-phase3.md)
- [Room lifecycle](framework-phase4.md)
- [Connection và dispatch](framework-phase5.md)
- [AI worker](framework-phase6.md)
- [Timeline và history](framework-phase7.md)
- [Release checklist](framework-release.md)
- [Gemstone Dynasty – lịch sử triển khai](astral-dominion.md)
- [Mẫu nhật ký phát triển](templates/development-progress.md)
- [Mẫu nghiệm thu/phát hành](templates/test-release.md)

## 12. Nhật ký hoàn thành game — Gemstone Dynasty (2026-12-31)

Game đầu tiên được hoàn thiện thêm trên baseline Framework V2: **Gemstone Dynasty** đã đóng phạm vi phát triển và chuyển sang bảo trì. Mốc frontend Production/Preview: `57b0a28fca71f070e2d4310d428aa46ae46af3b0`, cả hai READY tại thời điểm ghi nhận. Báo cáo chi tiết, thông số chốt, bằng chứng release trước đây, giới hạn vận hành và rollback: [Gemstone Dynasty — Completion & Production](astral-dominion.md).

Bài học áp dụng cho game mới:

1. Chốt GDD, dữ liệu và tên màu/ID trước khi triển khai; nguồn JSON là source of truth, không suy diễn từ ảnh. Giữ engine pure và cùng một engine cho local/server.
2. Tái sử dụng chính sách phòng, reconnect, worker bot, typography, lobby, i18n, activity, board fit và kết quả thay vì sao chép toàn bộ UI/luật của Gemstone. Legacy `astral-dominion` không phải scaffold chuẩn.
3. Tách trạng thái gameplay đã xác nhận khỏi animation; kết quả sử dụng modal chung, giữ board cuối trận để View board hoạt động đúng. Game quyết định thời lượng và ranking.
4. Đảm bảo README, GDD, How to Play và release note phản ánh bản đã phát hành, ghi chính xác commit, frontend/backend, phạm vi hỗ trợ, giới hạn và những gì chưa kiểm chứng.
5. Phân biệt **hoàn thành code / phát hành / nghiệm thu**: user đóng scope Gemstone, không đồng nghĩa mọi QA trên bản cuối đều xanh. Chưa chạy lại QA toàn bộ sau các thay đổi cuối; ghi rõ thay vì đánh dấu đạt mọi gate. Chỉ thực hiện kiểm thử mới khi chủ dự án yêu cầu theo workflow hiện tại.
6. Chỉ bắt đầu game mới trên preview riêng với backend phù hợp; không trộn feature chưa duyệt vào Production. Tài liệu project mới có thể tham khảo cấu trúc này nhưng không sao chép dữ liệu, thiết kế đặc thù hay asset game khác.

## Bài học bàn giao từ The Last Moon

Tham khảo [hồ sơ Phase 8.0](the-last-moon-test-release.md) khi game có vai trò bí mật, nhiều người quyết định cùng lúc hoặc chuyền thiết bị. Kiểm tra cả dữ liệu mỗi ghế nhận được lẫn sự kiện mà các ghế khác có thể quan sát. Với pha có đồng hồ, ngắt kết nối giữa pha và đo thời gian còn lại khi trở lại. Tách ba loại bằng chứng gồm ván chạy bằng engine, ván qua socket cô lập và trải nghiệm thật trên trình duyệt. Ghi rõ vòng đời phòng trên server trước khi hứa khôi phục sau khi khởi động lại.


## Framework V3 — shared infrastructure (V3.4–V3.8)

- Online registration: `onlineConfig` in `packages/game-core/src/registry.ts` is the source of truth for protocol, storage key, room-code length, server selection and directory decoration. Keep existing keys/routes stable; register the public directory provider explicitly. Hub tool visibility is not equivalent to online availability.
- Shared client: use `RoomEntry`, `WaitingRoom`, `LobbyReadyLeave`, `LobbyStartButton`, `useRoomConnection`, `ConnectionStatus`, `CommonDialog`, and semantic CSS in `ui/design-tokens.css`. Preserve game-specific visual themes through local overrides.
- Shared server: new games MUST use `PersistentSeatRooms` and `registerSeatSocket`. `room-lifecycle-policy.mjs` centralizes member lookup, host authorization, public lobby filtering and connected host candidates. As of V5.2.5 all online games use the canonical namespace /<protocol>, <protocol>:<event>, {code,match,revision,action} payload and {ok,room,id,token} entry ACK. Game-operation policies preserve persisted formats, authorization, reconnect and host-transfer timing without owning the wire contract. Do not create legacy adapters.
- Scaffold generates `packages/<game-id>/FRAMEWORK-INTEGRATION.md` as an opt-in checklist; it does not publish a game. Every online game must pass `scripts/qa/framework-compliance.mjs`; update the manifest and document any approved exception.


## Framework V3.9–V4.5: match experience baseline

- Reuse `ui/matchCopy.ts` for common EN/VI match labels. Do not translate server error codes or role identifiers on the wire; game-specific text remains in game adapters.
- Use `useControlledDialog` with native dialogs (CommonDialog, MatchInfo (combined/activity), MatchInspectorDialog). Escape and intentional backdrop clicks dismiss without confirming; do not dismiss on a drag started inside. Keep game-owned styles and information projections.
- Use `canUseHostMatchAction` or `RematchControl` for online result actions. Only an identified, connected host without busy/paused/blocked state can initiate rematch. Server authorization and phase validation remain authoritative. View board remains available independently of rematch; do not compute winners or ranks in shared UI.
- Use shared settings, visual-viewport responsive sizing, reduced-motion CSS, and the common sound gesture/volume pipeline. Game-specific prerecorded voice/ambience and server-owned phase timing are not replaced. Do not play a new sound or create another audio context outside user-approved controls.
- Each online game must declare its match adapter in `docs/framework-compliance.json`. The fast regression gate checks shared host-action and turn-feedback imports as well as the previous lobby contract.
- Browser smoke: `bash scripts/qa/match-framework-browser.sh` after local build/server dependencies and Playwright Chromium installation. CI builds against loopback endpoints and starts a temporary isolated server, then checks host exemption, guests' ready, start, board visibility and native dialog close behavior across the tested routes and two viewport sizes. This is not a full manual UX audit or a test of every possible game action, match result, reconnect or mobile device.

## Framework V5.2.1 — backend integration
Tất cả sáu game Online dùng PersistentSeatRooms và registerSeatSocket. Game mới dùng canonical handler set; không tạo compatibility wire mapping. Từ V5.2.5 không còn ngoại lệ wire compatibility; hook operations chỉ dành cho nghiệp vụ, persistence và projection. Giữ sessionStorage key, migrate credential cũ một lần; không hỗ trợ song song event cũ. Xem [Framework V5](framework-v5.md) về kế hoạch phát hành phối hợp.

## Bắt buộc trước mỗi đợt đồng bộ — feature ownership review
Đối chiếu [bảng chủ sở hữu và phát hiện audit V5.2.2](framework-feature-audit.md). Không bắt đầu xây component/hook/API khi capability đã có owner. Ghi mapping reuse/extend/new, consumer, invariant và lý do cho ngoại lệ; nếu hai phiên bản cùng tồn tại, xác định canonical trước khi chuyển. Game-specific adapter, projection bí mật và xác thực server là phạm vi cần giữ, không được xóa chỉ để giảm số file. Giữ gate kiểm tra và cập nhật owner map cùng thay đổi.


### V5.2.6 — runtime and layout standard
Use `createRoomBotJobs` and its `timers` owner for turn-based scheduling, `cancelRoom` on expiry, and `close` for store teardown. Supply authoritative game-specific deadline and current-state checks, never a second timer map; retain distinct phase-driven scheduling when justified (e.g. Last Moon). Use the existing lobby/match primitives and game-specific responsive board CSS: do not force identical breakpoints/layouts or introduce an accessibility redesign as an independent phase. Future shared experience features extend existing owners; no duplicate controls or state containers.


### V5.3.1 — in-match experience
Register a guide with `GameQuickStart` and reuse the same content from library and toolbar. Keep native rule dialog inside the existing tool placement (fixed table provides a dock ref to App's single MatchToolbar). Integrate `TurnNotice` with authoritative own-seat eligibility; hidden-tab attention follows the same notification preference and does not expose secret role/player names. Extend `sharedRoomErrorText` and existing notice/status instead of adding a duplicate alert system. MatchResults/engine remain authoritative for recap; preserve each game's board layout and breakpoints.


### V5.3.2 — Shared match toolbar

- `App` owns exactly one `MatchToolbar` (Rules → Sound → Settings → Fullscreen) using `GameQuickStart`, the existing audio listener, match preferences and fullscreen control. Shared visual format lives in `ui/match-experience.css`.
- Normal games render at the hub header; fixed boards provide a dock ref through `createToolbarDock`. SPL Local and Online share the same toolbar instance when entering/leaving the board; a fixed table takes precedence, and the covered hub header is hidden while SPL is playing. Do not mount another toolbar or duplicate controls. Hand settings, private phase information, game actions and board-specific responsive layouts remain game-owned.
- Regression target: V5.3.1 browser smoke found SPL's header Settings intercepting the in-table Rules click at 390px. The automatic smoke checks one toolbar, stable node identity across the lobby/match transition, dock location for SPL, and Rules/Settings interaction at 390px and 1440px. CI result is recorded by the workflow, not assumed.


### V5.3.3 — Public match information

- Reuse `MatchInfo` as the sole public information dialog. Combined mode (Abyss, SPL, Rail, Mosaic) displays player inspection and action log; `mode="activity"` (Gemstone) uses the same dialog and renderer without repeating its existing public player inventory. The old standalone `MatchActivityLog` is retired, not wrapped.
- Rail previously displayed the same history inline and in MatchInfo. The inline copy and its unused CSS are removed; the existing local/server history remains available in MatchInfo. Preserve the board, own destination tickets and authoritative game rules.
- `PublicMatchEvent`, `recentMatchEvents`, `appendMatchEvent` and `MATCH_EVENT_LIMIT` define the existing newest-first, 50-entry presentation/observation limit. Abyss local and observed SPL/Mosaic events share append/deduplication; authoritative game logs keep their existing producers and storage policies. No match archive is added.
- SPL local and online project only public counts through `splPublicPlayers` (hand count, captured count, trophies). Hidden card faces and claims are excluded. The Last Moon is explicitly `private-phase`: preserve the seat-specific private role/observations and discussion; never pass hidden roles, votes, chat or night actions to a public log or introduce a duplicate generic inspector.
- Compliance manifest records the mode for all six games; regression covers both shared modes, count-only SPL projection, capped/deduplicated events and one dialog at each online match viewport. V5.3.2 follow-up commit `fc33e8c1` passed the three CI workflows; V5.3.3 requires its own CI result.


### V5.3.3 follow-up — Gemstone Combined

Per project owner decision, Gemstone now uses `MatchInfo` combined mode in both local and online games. Five score-based games use combined mode; The Last Moon retains its private-phase UI. The shared activity-only mode remains an optional presentation for a future reviewed game, not another dialog or an active Gemstone path. `gemstonePublicPlayers` exposes public VP, total gems, purchased/reserved/noble counts, gemstone counts and permanent discounts; online reserved counts come from `sealedCount` rather than the redacted `sealed` array. Never render reserved card identities or faces. Existing collection inspection, inventory, log, engine and board layout remain unchanged.

## AI Agent UI/UX workflow
Áp dụng [AGENTS.md](../AGENTS.md), [WORKFLOW.md](../.agents/WORKFLOW.md) và [SKILL-REGISTRY.md](../.agents/SKILL-REGISTRY.md) trước khi triển khai. Dùng UI/UX Pro Max cho thiết kế layout, Impeccable cho audit/polish, Emil Kowalski cho motion khi phù hợp. Mỗi thay đổi code frontend phải qua final static review bằng Vercel Web Design Guidelines; engine/backend thuần không cần skill UI. Đối chiếu các giai đoạn trong [quy trình game mới V5](standards/07-new-game-workflow.md). Đọc adapter COMPATIBILITY.md trước tham chiếu upstream, ghi skill thực sự đã đọc, shared consumers, findings, SHA, CI, QA và deployment riêng theo mẫu WORKFLOW.md; không thay thế shared components hoặc tự chạy QA ngoài phạm vi.


### V5.4 completion checklist for new games
Trước khi thêm UI mới, đối chiếu [V5.4 UX audit](framework-v54-ux-audit.md#v546-closure-and-handoff) và [shared component contract](standards/06-shared-components.md). Dùng registry, GameQuickStart/GuideTrigger + GuideLanguageSwitch, RoomEntry/WaitingRoom/LobbyActions, đúng chính sách lobby, MatchToolbar duy nhất, MatchResults/ResultsActions hoặc RematchControl phù hợp với mode và kết quả của game. Khi replay bị khóa, truyền trạng thái host chuẩn để hiển thị lý do; không thay đổi ranking, thời lượng hoặc quyền server. Dùng lại nhãn trạng thái, token, locale, reduced-motion; reflow nội dung dài và giữ action hiển thị, không sao chép bố cục game khác. Tách code complete, CI, Production và QA acceptance; không tuyên bố pass kiểm thử thủ công khi chưa chạy. V5.5 chỉ nghiên cứu/mở rộng owner phục hồi trận local đang hoạt động và handoff riêng tư ở mode được hỗ trợ; không tạo kho lưu trận hoặc public hóa thông tin bí mật.
