# 06 · Đặc tả components và framework dùng chung — V5
Cập nhật 2027-01-02. Đọc cùng 01–05 và [quy trình game mới](07-new-game-workflow.md). Đây là hợp đồng tích hợp, không phải chỉ dẫn sao chép giao diện game khác.

## Phân lớp
| Lớp | Trách nhiệm |
|---|---|
| game-core | Registry, GameEngine, readiness, kiểu dữ liệu và policy chuẩn; không phụ thuộc React/Socket.IO |
| Engine game | Setup, decision, action, RNG, viewFor, results; không phụ thuộc UI, mạng |
| Room lifecycle | Session, membership, host, readiness, danh sách public |
| Connection controller | ACK, reconnect, sync, revision, session, replaced/kicked |
| UI chung | Hiển thị và yêu cầu thao tác; không tự cấp quyền hoặc tính kết quả |
| UI game | Bàn, thẻ, quân, tương tác đặc thù, theme riêng |

## Danh mục components
Tra cứu exported TypeScript props trước khi tích hợp. Adapter của game phải chuyển dữ liệu engine/room về shape công bố; không tự đặt props giả định.

| Component / hook | Hợp đồng và điều kiện nghiệm thu |
|---|---|
| RoomEntry | Tên, code, public/private, tạo/join; pending/error; không tạo hai phòng vì double-click |
| WaitingRoom | Thành viên, host, bot, visibility, readiness; thiết lập luật riêng qua extension; không lộ token |
| LobbyReadyLeave | Khách Ready/Cancel Ready, Leave có xác nhận; host không cần Ready |
| LobbyStartButton | Host được Start khi policy và điều kiện game đúng; disable pending |
| LobbyBotControls | Độ khó Easy / Normal / Hard / Expert; sức chứa, quyền host |
| InviteDialog | Code, link và copy; không đưa token vào URL |
| lobbyPolicyFor | Dự báo quyền Ready/Start/Leave; backend quyết định cuối |
| ConnectionStatus / RoomNotice | Connecting/cold start, reconnect, error, retry; không giả lập % mở server |
| CommonDialog | Confirm/cancel, notification, keyboard/focus; không dùng window.alert/confirm |
| MatchSettings / MatchInfo | Thiết lập và thông tin ván; giữ layout chung |
| TurnNotice | Người đang hành động, pha, chờ, timer nếu có; không có timer giả khi unlimited |
| MatchResults / ResultsActions | Rank, score/tie theo engine; điều hướng kết thúc nhất quán |
| RematchControl / canUseHostMatchAction | Host hợp lệ, phase, pending, animation; server kiểm tra lại |
| MatchInspector | Chi tiết công khai; không nhận hidden state |
| ResourceReturnProgress | Số lượng tài nguyên cần hoàn trả và tiến độ; engine quyết định |
| useCompactBoardFit / BoardMotion | Vừa viewport, responsive; animation không thay thế action server |
| Typography / design tokens | Inter; bgh-type-*; --bgh-type-*, --bgh-text-*, --bgh-weight-*; theme cục bộ |

Vị trí: apps/web/src/app/online/ cho lobby/transport/invite; apps/web/src/app/ui/ cho UI/dialog/match presentation. Xem [Shared Match Presentation](../shared-match-presentation.md) và source exports. Nếu thiếu khả năng, mở rộng component chung bằng props tương thích, thêm test; không fork vào thư mục game.

## Online contract
- Registry onlineConfig (protocol, sessionKey, codeLength, server, directoryIcon, directoryTone) trong packages/game-core/src/registry.ts; đăng ký provider public directory. Không trùng protocol hoặc storage key.
- useRoomConnection<R>(protocol, enabled, serverUrl?) nhận room có code/revision/match, trả state cùng request(event,data), retry(), forgetSavedSession(). Hook quản lý socket; không import socket.io-client trong game lobby.
- roomProtocol.ts chuẩn hóa ACK, revision/match, session id và wire. roomConnection.ts sở hữu reconnect, refresh, session, loại snapshot lỗi thời. Không tự gửi lại action khi ACK mất.
- Public room chỉ hiển thị lobby chưa bắt đầu, còn chỗ và có người thật kết nối. Join intent vào game đúng route; không tự tạo phòng thay phòng biến mất.
- Host miễn Ready. Người thật còn lại phải connected và Ready, đủ min/max, bot sẵn sàng. Kiểm tra lại sau disconnect/transfer/rematch. Timer pha bắt buộc khác timer lượt và reconnect grace.
- Server authoritative; kiểm tra membership/host/revision/match/actor/legal action trước ghi dữ liệu. Mỗi người chỉ nhận projection an toàn.

## Server contract V5
- RoomLifecycle (room-lifecycle-core.mjs) cung cấp member, authorizeHost, connectedHost, publicLobby, readiness, findSession qua field mapping; room-lifecycle-policy.mjs và game-core/lobbyReadiness là nguồn chung.
- Game mới phải dùng PersistentSeatRooms + registerSeatSocket. Game-specific store sở hữu create/setup, view, action, rematch, expiry, transition, bot; không sao chép snapshot của game khác.
- room-request-binder.mjs thống nhất ACK, envelope, rate limit và error formatting. Giữ schema event/action; SPL có allowlist và IP limit riêng. Không log token, stack trace hoặc hidden state trả client.
- Từ V5.2.5, tất cả game Online dùng PersistentSeatRooms và registerSeatSocket với namespace, event, payload và ACK canonical. Field mapping và hooks serialize/restore giữ snapshot hiện có; Abyss dùng transaction rollback chung. Không còn ngoại lệ wire compatibility. Compliance yêu cầu backendContract room-lifecycle-v5; không có backend exemption mới.
- Snapshot phục hồi không phải lịch sử trận. Không thay đổi schema khi chưa có migration và phương án rollback.

## UI, localization và asset
Hub/Lobby/Match/Results cùng font, semantics, dialog, EN/VI; theme riêng ở board/artwork. Desktop/mobile: hạn chế cuộn ngang, tap target, keyboard focus, không che action; đầy đủ loading/empty/disabled/error. Asset nguyên bản hoặc có quyền sử dụng; lưu nguồn/giấy phép/locale; âm thanh có mute và fallback, không khóa engine nếu thiếu bản ghi. Thay đổi shared component cần test regression tất cả game chịu ảnh hưởng. Import chung không tự chứng minh UX đã đồng bộ.

## V5.1 — Kiểm soát đăng ký
CI đối chiếu registry với `packages/<id>/framework-integration.json` (game mới), route theo scope đã chốt, năm tài liệu tại docs/ và bảng provider public ở server. Mỗi provider có ID trong dấu nháy trên một dòng riêng. Không dùng ngoại lệ legacy cho game mới. Gate kiểm tra cấu trúc/khai báo, không chứng minh tính đúng của luật, quyền tài sản hay chất lượng UX.

## Kiểm tra chống lặp tính năng
Trước khi sửa/thêm capability, đọc [Feature ownership audit](../framework-feature-audit.md) và tra source export/call sites hiện tại. Mỗi capability có một chủ sở hữu canonical; ưu tiên reuse hoặc mở rộng API tương thích. Adapter game chỉ chuyển dữ liệu, theme, nội dung hoặc quy tắc đặc thù. Không tạo engine, state, transport, timer, storage hoặc UI tương đương thứ hai chỉ vì game khác đang có wrapper riêng. Phân biệt kiểm tra bảo vệ ở client/server và projection riêng với logic trùng lặp sai. CI kiểm tra re-export của các đường dẫn engine legacy đã biết; các overlap khác cần review nguồn và regression thực tế.

### V5.2.3 — owner map update
- OnlineLobbyFrame + useLobbyEntry: bắt buộc dùng cho lobby; metadata code/capacity/invite từ registry, TURN_SECONDS từ game-core; không tạo state nhập phòng hoặc route mapping riêng nếu không có nhu cầu đặc thù đã duyệt.
- SeatLobbyContent: mặc định cho game dùng chuẩn seated lobby (RoomEntry, WaitingRoom, LobbyActions, lobbyPolicyFor); custom deck hoặc UI đặc thù có thể lắp primitives trên cùng frame và draft hook. Kiểm tra compliance qua composition, không bắt wrapper import lại từng component.
- TurnClock/useCountdownSeconds: đồng hồ lượt theo deadline với format riêng; pha bắt buộc và animation hold vẫn do game quyết định. MatchInfo (combined hoặc activity) là owner cho nhật ký công khai, không thêm widget đọc cùng tập sự kiện.
- gameSound (playGameSound/unlockGameAudio) là owner cue âm thanh; không import Experience.tsx của game khác. Preferences chung quản lý âm lượng, bật/tắt, motion; thiết lập riêng chỉ cho khả năng đặc thù.
- publishSeatViews: chỉ emit viewFor của ghế tới socket tương ứng; không dùng broadcast cho hidden state. registerSeatSocket extraActions: tác vụ ngoài canonical handler (chat/deck setup) phải dùng cùng ACK/member lookup/rate-limit, giữ game-specific validation. Không mở listener song song.


### V5.2.4 — socket operation ownership
`registerSeatSocket` sở hữu duy nhất entry, resume, sync, authorization, mutation, publish, leave và đăng ký disconnect. Cập nhật V5.2.5: xóa `wire.adapt`. `operations` chỉ khác về nghiệp vụ, giao dịch, projection và thông báo; không chuyển event/ACK hay thay đổi code payload. Game mới dùng canonical handler và `extraActions` khi cần. Không đăng ký handler hoặc connection listener thứ hai.


### V5.2.5 — canonical Online protocol
Mọi game dùng `/<protocol>`, `<protocol>:<event>`, `code` cho yêu cầu có thành viên, `match` và `revision` cho action/đồng bộ; entry ACK `id,token,room`, mutation ACK `room`, leave ACK `{ok:true}`. Không dùng memberId/matchId/version như alias wire. Client giữ khóa sessionStorage hiện hữu, đọc credential cũ và ghi lại `id` sau resume thành công. Projection thời gian nhận snapshot và điều kiện refresh là chính sách hiển thị, không phải ngoại lệ transport. Phát hành frontend/backend cùng commit; tab cũ cần reload.


### V5.2.6 — timer and bot ownership
`room-timers.mjs` owns keyed timer creation/replacement/cancel/prune/close; `createRoomBotJobs` owns that timer domain and worker tickets. Games supply due-time and isCurrent/finish policies, never parallel timer maps. Use cancelRoom on expiry, close when store shuts down; Abyss may keep a separate takeover timer domain using the same primitive. Moon's existing phase-driven sweep is distinct and must retain its logic. CSS responsive của bàn chơi vẫn thuộc từng game; chỉ mở rộng các shared component hoặc sửa lỗi hiển thị có bằng chứng, không ép chung breakpoint.


### V5.3.1 — shared experience
`GameQuickStart` là entry point của nội dung hướng dẫn hiện có; dùng `GuideTrigger` cho nút How to play (library) hoặc Rules (toolbar). Không tạo bản luật thứ hai trong trận. Game có bàn fixed che header cung cấp dock ref cho `MatchToolbar` do App sở hữu (như SPL), không mở thêm thanh công cụ. `TurnNotice` sở hữu nhắc lượt; `pageTitle` sở hữu title và chỉ đánh dấu tab ẩn khi người chơi Online tới lượt, dùng preference hiện có, không hiện tên/vai trò bí mật. `sharedRoomErrorText` và `RoomNotice` mở rộng phản hồi action, không đổi error code, không thêm popup cạnh tranh. Kết quả vẫn dùng MatchResults và dữ liệu engine.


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


### Waiting-room metadata and editor

`WaitingRoom` owns the compact room identity (visibility, name/code, turn limit), invite and host-only Edit room control. The optional metadata form is closed by default and full-width when opened. It uses its own grid rather than `bgh-room-actions`; on narrow containers fields and actions reflow. Cancel discards the draft; Save stays disabled until changes exist and the editor closes on authoritative metadata updates, not merely a submission. Guest lobbies never mount the editor. Reuse existing room settings action and theme tokens; game themes must not override the layout.


### V5.4.4 motion interruption contract
- BoardMotion is presentation only. When a consumer changes locale, density or board arrangement, pass a stable `layoutKey` describing the layout; the hook discards cached coordinates and active flights when it changes. No replay of already observed events. Missing anchors or an invalidated geometry are a reason to skip visual flights, not game actions.
- Native controlled dialogs close through their existing callback, without an exit-animation lock; do not dismiss a reopened dialog on an obsolete native close event. A cancelled pointer gesture must not arm backdrop dismissal.
- Purely decorative fixed flight clones must be hidden under reduced motion; the underlying board and useful textual feedback remain visible. Never remove or speed up an authoritative timeline just to hide an animation. Game-specific result and night timing stay game-owned.


### V5.4.5 shared responsive contract
- Directory room rows use public-room icon/identity/occupancy/action tracks only when those fields exist. ResumeRooms opts into the two-column `bgh-directory-room--resume` variant; keep Reconnect a real link, not a duplicate session action.
- Lobby identities, localized status and actions must reflow without zero-width player names; room metadata and user-provided names/labels wrap rather than hiding important information. Retain existing compact board constraints and game-specific scrolling.
- The single MatchSettings panel in the Hub header uses `--bgh-header-height` for its narrow/low-viewport offset, with bounded internal scrolling; fixed-table docks stay game-owned. Keep native dialog close controls reachable on narrow/low screens. Preserve the existing responsive grid, breakpoints and theme tokens; verify affected viewports when QA is authorized.


### V5.4.6 final UI contract
- A disabled match action uses `matchActionUnavailableReason` from the same `MatchActionState` used for the host guard and `matchCopy` for EN/VI. Pass `replayState` to ResultsActions instead of only a boolean where the state is available. For game-owned intermediate results (Abyss next dive), translate contextual waiting/blocked reasons without changing authorization, timing or progression. View board or local result reveal remains independent of the host guard.
- Paused directory data must be explicitly labelled as last update; no new polling/store. Preserve real reconnect links, guest readiness, existing locale preferences and game-specific guidance.
- V5.4 code closure, CI status, Production status and QA acceptance are separate. See [UX audit](../framework-v54-ux-audit.md#v546-closure-and-handoff) and [current roadmap](../framework-v5.md).

### V5.5.2 — Local snapshot I/O (existing supported modes only)

- `experience/localSnapshot.ts`: `readLocalSnapshot` returns restored/missing/invalid/unavailable; `snapshotValue` adapts existing nullable call sites; `writeLocalSnapshot` safely writes one committed snapshot or explicitly clears it. Never clear on a failed read. UI status/notice policy is separate.
- Abyss and SPL own their `localSave.ts` validators, Gemstone retains its `localMatch.ts` versioned codec. Existing keys, committed-before-presentation boundaries, optional legacy data and latest finished-state policy remain unchanged. No automatic serialization of UI selection, event animation, or storing a separate archive.
- Rail and Mosaic have existing statistics only; Moon is intentionally in-memory. Do not extend Local recovery or reuse online ResumeRooms without approved scope. See [Local recovery audit](../framework-v55-local-recovery-audit.md).

### V5.5.3 — Existing private handoff

The Last Moon Local owns the ephemeral `privateHandoff.ts` authorization gate, not the shared online reconnect UI. Revoke an opened seat on hide/background/transfer/exit; require explicit opening with a new scoped ticket; retain committed same-seat acknowledgement, hide later phases and unmount private DOM. No storage, public MatchInfo or telemetry for hidden information. Do not add a generic handoff owner to other games without a supported privacy policy.

### V5.5.4 — Local recovery feedback

`useLocalRecovery` tracks storage outcome only; do not put match state, private fields or engine error policy in the feedback hook. `LocalRecoveryNotice` uses existing RoomNotice and SharedLobby notice slot; in-game place within existing status/header regions. Missing/restored need no separate UI; invalid requires safe explanation before the existing new-match action, unavailable/write/clear failures remain non-blocking. Explicit reset uses ConfirmButton and game-owned clear. Do not write or clear on invalid read; do not put Local snapshots into Online ResumeRooms.

### V5.5.5 — Capability closure

[Final six-game matrix](../framework-v55-local-recovery-audit.md#v555--closure-and-new-game-contract-2027-01-03): only Abyss/SPL/Gemstone use active snapshot I/O and feedback; Rail/Mosaic statistics and Moon memory-only handoff stay separate. New games must explicitly choose Local recovery and retention in GDD; no automatic persistence for every localRoute. No broad archive or cross-tab/cloud synchronization. Game-owned validated commit and discard remain separate from safe warning presentation. Device QA is distinct from CI smoke.
