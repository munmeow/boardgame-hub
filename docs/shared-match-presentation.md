# Shared Match Presentation — Framework V2

Các thành phần sau được chuẩn hóa từ đợt hoàn thiện Gemstone Dynasty (3.7). Chỉ là lớp trình bày, không thay đổi luật, room protocol hoặc yêu cầu lưu trữ. Game khác chủ động sử dụng khi có nhu cầu; không áp dụng CSS hay bố cục tự động cho game cũ.

## Danh mục sử dụng

| API | File (trong `apps/web/src/app/`) | Vai trò |
|---|---|---|
| `useConfirmedActivity` | `experience/useConfirmedActivity.ts` | Nhận snapshot xác nhận, so sánh qua adapter của game, tự ẩn hoạt động gần nhất. |
| `MatchActionNotice` | `ui/MatchPresentation.tsx` | Thông báo ngắn, không chặn thao tác; hỗ trợ nội dung/hình riêng. |
| `MatchPanelTrigger` | cùng file | Nút mở thông tin từ toàn bộ panel; panel cha phải position: relative, không chồng lên nút tương tác khác. |
| `MatchInspectorDialog` | cùng file | Dialog có trạng thái open được điều khiển, focus trap/Escape native, tiêu đề và nút đóng có nhãn. |
| `ResourceReturnProgress` | cùng file | Hiển thị số cần trả, đã chọn, tiến độ và số tài nguyên sau khi trả. Không xác thực nước đi. |
| `ScoreBreakdown` | `ui/MatchResults.tsx` | Hiển thị từng nguồn điểm, số lượng tùy chọn và ghi chú. Không tự sắp xếp hạng. |
| `useCompactBoardFit` | `ui/useCompactBoardFit.ts` | Đo chiều cao còn lại, kích thước phần bàn chính và thẻ mẫu; cập nhật khi resize/orientation. |

Dùng thêm `MatchInfo`, `TurnNotice`, `MatchResults`, `Standings`, `ResultsActions` đã có. Các primitive mới không cần dependency hoặc backend mới.

## 1. Hoạt động vừa xác nhận

```tsx
const recent = useConfirmedActivity({
 game: visibleGame,
 matchKey,
 connected,
 revision: online ? room.revision : undefined,
 derive: derivePublicActivity,
 durationMs: 2600,
});
return recent && <MatchActionNotice key={recent.sequence}>
 {renderActivity(recent)}
</MatchActionNotice>;
```

- `derivePublicActivity(before, after)` là hàm thuần, ổn định ở cấp module, trả payload công khai hoặc null. Chỉ dùng snapshot đã xác nhận; không dựa vào thao tác chọn tạm, timer hoặc chữ dịch để tính luật.
- `matchKey` phải đổi khi rematch/room đổi; revision là số phiên bản tăng đơn điệu (nếu có). Khi bỏ lỡ revision, reconnect, hoặc đổi trận, hook lấy baseline mới chứ không phát lại hành động cũ.
- Game quyết định chính xác actor, hành động, các mục được highlight và nội dung public. Không đọc danh tính thẻ ẩn của ghế khác, seed/deck, hoặc thông tin bí mật để tạo thông báo. Không dùng hook như journal hoặc nguồn sự thật.
- Dữ liệu hoạt động chỉ ở bộ nhớ; tự xóa sau durationMs. Không thêm lưu lịch sử, replay hoặc spectator. CSS hiệu ứng tôn trọng prefers-reduced-motion.

## 2. Panel và dialog kiểm tra

```tsx
<article style={{position:"relative"}}>
 {/* thông tin public ở đây */}
 <MatchPanelTrigger label={t.viewPlayer} onOpen={() => setPlayerId(player.id)} />
</article>
<MatchInspectorDialog
 open={!!selectedPlayer}
 title={selectedPlayer?.name ?? t.players}
 closeLabel={t.close}
 onClose={() => setPlayerId(null)}>
 {selectedPlayer && renderPublicCollection(selectedPlayer)}
</MatchInspectorDialog>
```

Nếu panel có các nút tương tác khác, dùng nút mở chi tiết riêng thay vì phủ cả panel. Nội dung dialog chỉ nhận projection đã được phép xem. Cập nhật dữ liệu công khai theo snapshot hiện tại; đặt lại lựa chọn khi đổi trận. Có thể truyền className, headerClassName, closeClassName để giữ theme, không tạo một hệ modal thứ hai.

## 3. Tiến độ và kết quả

`ResourceReturnProgress` nhận required, selected, inHand, limit và các nhãn đã dịch; engine/selector vẫn chịu trách nhiệm số lượng bắt buộc, các loại tài nguyên hợp lệ, tổng cap và nút xác nhận. Dùng data-ready/data-valid để theme phân biệt trạng thái; không chỉ dựa vào màu.

`ScoreBreakdown` nhận items với id/label/value và count tùy chọn, note tùy chọn; lồng vào detail của Standings. Điểm, rank, lý do hòa hoặc bỏ cuộc phải đến từ luật/engine hoặc kết quả server, không tính thứ hạng trong component. Hiển thị lời giải thích hòa điểm chỉ khi áp dụng đúng với game.

## 4. Responsive fit

```tsx
const FIT = {
 boardSelector: ".game-board",
 primarySelector: ".game-market",
 sampleSelector: ".game-card",
 observeSelector: ".game-header,.game-players,.game-market",
 rows: 3,
};
useCompactBoardFit(rootRef, showBoard, language, FIT);
```

Khai báo FIT ngoài component để ổn định. Hook đặt CSS variables trên root riêng:
- `--bgh-fit-item-height`: chiều cao mục tham chiếu, có min và khoảng chừa đáy cấu hình được.
- `--bgh-primary-item-width`: chiều rộng mẫu thực đo.
- `--bgh-primary-height`: chiều cao khu vực bàn chính.

Options mặc định: portraitMaxWidth=760, minDesktopItemHeight=100, minLandscapeItemHeight=74, desktopBottomReserve=94, landscapeBottomReserve=20 (px). CSS tự lựa chọn kích thước tối thiểu có thể đọc, bố cục ngang/dọc và giới hạn cuộn. Không cố định toàn bộ board trong một viewport quá nhỏ làm mất thao tác. Giữ bố cục board khi View Board sau trận, tắt hành động chơi trong phase finished. Observer và resize listener được dọn khi unmount.

## 5. Theme và nghiệm thu

Dùng Inter, typography tokens và CSS scope của từng game. Shared CSS chỉ tác động các class opt-in; có thể dùng các biến --bgh-match-accent, --bgh-match-border, --bgh-match-surface, --bgh-match-text, --bgh-match-success, --bgh-match-warning. Không đặt màu hardcode vào game khác chỉ vì dùng component chung.

Gemstone Dynasty là implementation đầu tiên của bộ primitive; adapter nhận dữ liệu public, luật mua/Reserve/trả Gold, dữ liệu bài, AI, engine và online protocol vẫn ở game. Các game khác có thể dùng từng thành phần độc lập; không phải port đồng loạt. Khi được yêu cầu kiểm thử, nghiệm thu riêng Local/Online, reconnect, rematch, private view, keyboard/Escape, mobile hai hướng, reduced motion và kiểm tra không ảnh hưởng các game còn lại.

## 6. Animation Framework (BoardMotion)

`experience/BoardMotion.tsx` cung cấp `useBoardMotion`, `BoardMotionLayer` và `BoardMotionSpec`. Gắn `data-bgh-motion` ID ổn định cho nguồn/đích trên bàn. Hook đo trước/sau snapshot, nhận sequence của `useConfirmedActivity`; mỗi spec chứa from/to (ID hoặc danh sách fallback), visual ReactNode công khai, width/height, timing và tùy chọn risePx/endScale. Render layer bên trong root theme; không di chuyển DOM thật hay thay đổi state. Mất anchor/ngoài viewport thì bỏ hiệu ứng; resize, scroll, đổi trận hoặc reduced motion hủy hiệu ứng. Tốc độ tuân theo MatchPreferences. Không khóa điều khiển hoặc chờ animation trước khi gửi action.

Gemstone dùng adapter cho gem đi/đến bank, thẻ mua/Reserve/được bổ sung, Nobles và điểm tăng. Chỉ thẻ công khai được dùng làm visual; Reserve úp dùng mặt sau theo cấp. Các game mới có thể tái sử dụng layer mà không phụ thuộc Gemstone.

Thông báo milestone (ví dụ vào vòng cuối) dùng một `useConfirmedActivity` độc lập với adapter nhận diện chuyển trạng thái, hiển thị một lần; nhãn trạng thái lâu dài đọc từ snapshot. Không tự quyết định điều kiện thắng trong animation.

## 7. Phản hồi giá trị và thành phần điểm

- `MatchValueDelta` (MatchPresentation): nhận delta có dấu, nhãn đã dịch và suffix tùy chọn. Chỉ render số khác 0 từ activity được xác nhận; game tự đặt vị trí trên anchor hiện có. Dùng key sequence để hiệu ứng vào chạy lại đúng sự kiện. Không thêm row hoặc thay đổi kích thước bàn. CSS có dấu +/- và màu phân biệt; hỗ trợ reduced motion.
- `ScoreComposition` (MatchResults): nhận segments gồm id/label/value không âm, render tỷ lệ điểm và nhãn hỗ trợ tiếp cận; dùng cạnh `ScoreBreakdown` khi có nhiều nguồn điểm. Không tính rank hay kết quả thay engine; theme có thể tùy chỉnh --bgh-match-accent và --bgh-score-secondary.
- `MatchInspectorDialog` có tùy chọn `dismissOnBackdrop` cho thao tác chạm ngoài dialog. Mặc định tắt để không thay đổi hành vi các game đã dùng component. Game quản lý việc đóng selection lỗi thời khi snapshot xác nhận thay đổi hoặc trận kết thúc.
- `MatchActivityLog` (MatchExperience): chỉ hiển thị nhật ký công khai trong trận hiện tại, không cần tab Players khi đã có panel thông tin trên bàn.

## 8. Hiệu năng trình bày

- `useCompactBoardFit` gom resize/orientation và ResizeObserver theo requestAnimationFrame, chỉ ghi CSS custom property khi giá trị thay đổi. Lần đo đầu vẫn đồng bộ để giữ layout, hủy frame/observer khi unmount.
- `useBoardMotion` đo anchor khi snapshot, event sequence hoặc layout key/specs đổi; truyền specs ổn định qua useMemo và layoutKey khi game đổi ngôn ngữ/bố cục mà không đổi snapshot. Resize/scroll gom theo frame, hủy motion cũ và cập nhật baseline; reduced motion vẫn được tôn trọng.
- Tính action hợp lệ, affordability, bonus, event label và kết quả bằng useMemo từ snapshot đã xác nhận. Memo hóa artwork thuần theo ID/cấp/màu để tránh dựng lại SVG không đổi. Không cache dữ liệu bí mật, không memo hóa RNG hoặc thay đổi engine.
- Với Local, tính state mới một lần rồi cập nhật có điều kiện nếu snapshot đầu vào vẫn hiện hành; tránh ghi đè state mới bằng thao tác cũ khi bấm nhanh. Online tiếp tục dùng revision/match và controller hiện có.

## 9. Công bố kết quả và thời lượng hoàn thiện (2026-12-31)

`MatchResults` có tùy chọn `overlay` cùng `modal` để dùng lớp kết quả phủ bàn chơi, theo format Mosaic/Rail. Dùng `ResultHeading`, `Standings`, `ResultsActions`, tùy chọn `ScoreBreakdown`/`ScoreComposition`; nhận rank/winners từ engine hoặc server. `TurnNotice` nhận `durationMs` tùy chọn (mặc định của game khác vẫn 1700ms).

Gemstone giữ board mounted khi kết thúc và chỉ trì hoãn presentation khoảng 1,8s ở tốc độ 1× để chạy motion cuối, sau đó mở overlay; không trì hoãn logic hoặc kết quả server. View board đóng overlay chứ không dựng lại giao diện setup. Với reduced motion, công bố ngay. Thời lượng cụ thể có thể cấu hình theo game và MatchPreferences; không sao chép timing Gemstone sang game khác khi chưa cần. CSS scope, không bắt buộc migrate các game hiện hữu.

Xem [báo cáo hoàn thành Gemstone](astral-dominion.md) để biết baseline phát hành và lưu ý QA.


## Framework V3.9–V4.5: match experience baseline

- Reuse `ui/matchCopy.ts` for common EN/VI match labels. Do not translate server error codes or role identifiers on the wire; game-specific text remains in game adapters.
- Use `useControlledDialog` with native dialogs (CommonDialog, MatchInfo, MatchInspectorDialog). Escape and intentional backdrop clicks dismiss without confirming; do not dismiss on a drag started inside. Keep game-owned styles and information projections.
- Use `canUseHostMatchAction` or `RematchControl` for online result actions. Only an identified, connected host without busy/paused/blocked state can initiate rematch. Server authorization and phase validation remain authoritative. View board remains available independently of rematch; do not compute winners or ranks in shared UI.
- Use shared settings, visual-viewport responsive sizing, reduced-motion CSS, and the common sound gesture/volume pipeline. Game-specific prerecorded voice/ambience and server-owned phase timing are not replaced. Do not play a new sound or create another audio context outside user-approved controls.
- Each online game must declare its match adapter in `docs/framework-compliance.json`. The fast regression gate checks shared host-action and turn-feedback imports as well as the previous lobby contract.
- Browser smoke: `bash scripts/qa/match-framework-browser.sh` after local build/server dependencies and Playwright Chromium installation. CI builds against loopback endpoints and starts a temporary isolated server, then checks host exemption, guests' ready, start, board visibility and native dialog close behavior across the tested routes and two viewport sizes. This is not a full manual UX audit or a test of every possible game action, match result, reconnect or mobile device.


## V5.4 final match UI notes
Use `MatchInfo` with its combined/activity mode; the old MatchActivityLog is retired (V5.3.3). Five score-based games use combined; The Last Moon retains private-phase presentation. `ResultsActions` supports `replayState` for the existing host-state policy and localized disabled reason; keep optional boolean for legacy/non-host gates. Use a game-owned context for intermediate results, e.g. Abyss next dive, not a second rematch system. Keep the shared toolbar's current dock and the responsive header offset, cancel stale BoardMotion on layoutKey changes, preserve the game-specific animation timing and hidden-information policy. See [current V5.4 scope and QA evidence](framework-v54-ux-audit.md#v546-closure-and-handoff).
