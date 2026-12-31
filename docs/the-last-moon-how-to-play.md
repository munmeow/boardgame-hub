# The Last Moon · How to play / Cách chơi

[GDD v1.1](the-last-moon.md) · [Hub](../apps/web/src/app/games/the-last-moon/OnlineGuide.tsx) · [Engine](../packages/the-last-moon/src/index.ts) · Phase 8.1 · 2026-12-31

## Tiếng Việt

### Chơi nhanh

**Mục tiêu** — Phe Dân tìm Ma sói. Sói tìm cách sống sót. Thợ thuộc da muốn bị loại. Bạn dùng kỹ năng của vai ban đầu, nhưng thắng hay thua theo lá bài trước mặt khi kết thúc.

**Chia bài** — 3–10 người. Chọn bộ mặc định hoặc số thẻ bằng số người cộng 3. Mỗi người nhận một thẻ bí mật, ba thẻ còn lại úp giữa bàn. Với 5 người, dùng 8 thẻ.

**Bộ tùy chỉnh** — Chọn ít nhất một Ma sói. Thợ xây phải đi theo cặp. Kẻ mất ngủ cần có Kẻ trộm hoặc Kẻ gây rối. Có tối đa 2 Sói, 2 Thợ xây, 3 Dân làng và 1 thẻ cho mỗi vai khác.

**Một đêm** — Xem vai riêng rồi xác nhận. Làm theo quản trò khi đến lượt. Chỉ xem lá bài mà kỹ năng cho phép. Nếu đổi bài, bạn không thức dậy lần nữa theo vai mới.

**Ví dụ đổi vai** — An là Kẻ trộm, đổi với Bình và thấy lá Ma sói. Nếu không ai đổi tiếp, An thuộc phe Sói và Bình là Kẻ trộm. Bình không được dùng kỹ năng trộm.

**Khi trời sáng** — Kể lại thông tin, hỏi về những lần đổi bài và suy luận vai cuối. Thảo luận không giới hạn thời gian. Khi tất cả sẵn sàng, mỗi người bí mật bỏ một phiếu cho người khác.

### Vai trò

8 vai đầu thức dậy theo thứ tự dưới đây nếu có trong bộ bài. Ba vai cuối không thức dậy.

- **Ma sói** — Nhận diện các Ma sói khác. Nếu là Sói duy nhất trong nhóm người chơi, bạn có thể xem một bài giữa.
- **Tay sai** — Nhận diện Ma sói. Họ không được biết bạn là Tay sai.
- **Thợ xây** — Tìm Thợ xây còn lại trong nhóm người chơi.
- **Tiên tri** — Bạn có thể xem bài của một người khác hoặc hai bài giữa. Chọn nhóm mới sẽ bỏ lựa chọn cũ.
- **Kẻ trộm** — Bạn có thể đổi bài của bạn với một người khác rồi xem bài mới của bạn.
- **Kẻ gây rối** — Bạn có thể chọn hai người khác để đổi bài cho nhau. Bạn không được xem bài của họ.
- **Kẻ say rượu** — Bạn phải chọn một bài giữa để đổi với bài của bạn. Bạn không được xem bài mới.
- **Kẻ mất ngủ** — Xem lại bài của bạn sau các lượt đổi bài trong đêm.
- **Thợ săn** — Không thức dậy ban đêm. Nếu cuối ván bạn là Thợ săn và bị loại, người bạn bỏ phiếu cũng bị loại.
- **Thợ thuộc da** — Không thức dậy ban đêm. Nếu cuối ván bạn là Thợ thuộc da, bạn thắng khi bị loại.
- **Dân làng** — Không thức dậy ban đêm. Khi thảo luận, đối chiếu lời kể để tìm Ma sói.

### Bỏ phiếu & thắng

**Khóa phiếu** — Chọn người khác. Bạn có thể đổi mục tiêu trước khi xác nhận. Sau khi xác nhận, phiếu bị khóa và chỉ công bố khi mọi người bỏ xong.

**Ai bị loại?** — Nếu số phiếu cao nhất từ 2 trở lên, tất cả người cùng đứng đầu bị loại. Ví dụ 2–2–0–0 loại hai người. Với 1–1–1, không ai bị loại. Thợ săn bị loại kéo theo người mà họ bỏ phiếu.

**Phe Dân** — Xét vai cuối của người chơi, bỏ qua ba thẻ giữa. Dân thắng nếu ít nhất một Sói bị loại, hoặc nếu không ai là Sói và không ai bị loại.

**Ma sói và Tay sai** — Nếu có Sói trong nhóm người chơi, Sói và Tay sai thắng khi không Sói nào bị loại và Thợ thuộc da cũng không bị loại.

**Không có Sói** — Nếu tất cả Sói đều ở giữa, Tay sai thắng khi có người khác bị loại và Thợ thuộc da không bị loại. Nếu không phe nào đạt điều kiện thắng, tất cả cùng thua.

**Thợ thuộc da** — Thắng khi bị loại. Nếu một Sói cũng bị loại, Thợ thuộc da và phe Dân cùng thắng. Nếu không, chỉ Thợ thuộc da thắng.

### Local

**Thiết lập ghế** — Chọn 3–10 ghế với ít nhất một người thật. Bot có thể ngồi các ghế còn lại. Đổi số ghế sẽ đặt lại bộ bài mặc định.

**Chuyền máy** — Chỉ người có tên trên màn hình mới mở thông tin riêng. Hoàn tất thao tác và che màn hình trước khi chuyền máy, kể cả khi không có kỹ năng. Đồng hồ kim tiến theo lượt chuyền máy từ 22:00 đến 06:00. Không giới hạn thời gian thao tác.

**Thảo luận chung** — Cùng trao đổi trực tiếp. Dùng câu hỏi có sẵn để hỏi bot. Sau đó chuyền máy cho từng người xác nhận riêng và bỏ phiếu.

**Xem lại ván** — Xem vai đầu, vai cuối, các lần đổi và phiếu bầu. Chơi lại giữ nguyên ghế và bộ bài. Ván Local không được lưu khi đóng trang.

### Online

**Phòng riêng** — Mỗi người dùng thiết bị riêng. Tạo phòng và gửi liên kết hoặc mã 6 ký tự. Phòng 3 người có bộ cố định; phòng 4 người chỉ dùng Classic, More Bluffing hoặc Solo-Wolf (đổi bằng nút +/− hiện tại); từ 5 người có thể tùy chỉnh theo luật. Chốt bộ bài, rồi tất cả kể cả chủ phòng chọn Sẵn sàng. Chủ phòng bắt đầu ván.

**Hai đồng hồ** — Số ở giữa là số giây còn lại của lượt. Đồng hồ kim bên phải mô phỏng từ 22:00 đến 06:00. Khi ván tạm dừng, cả hai đồng hồ cùng dừng.

**15 giây mỗi vai** — Mỗi loại vai thức dậy có trong bộ bài được 15 giây, kể cả khi ở giữa hoặc đã xác nhận sớm. Hai Sói dùng chung một lượt. Bốn loại vai thức dậy mất 60 giây, chưa tính tạm dừng.

**Khi hết giờ** — Hệ thống xác nhận nhận diện và bỏ qua kỹ năng tùy chọn chưa dùng. Kẻ say rượu tự đổi với một lá giữa ngẫu nhiên. Kẻ mất ngủ vẫn nhận thông tin về lá hiện tại.

**Kết nối lại** — Giữ nguyên thẻ trình duyệt. Ván tạm dừng khi mất mạng. Sau 120 giây, bot tiếp quản ghế mất kết nối. Khi trở lại, kiểm tra lượt vì hành động của bot được giữ nguyên.

**Thảo luận** — Chat trong phòng khi trời sáng. Bot thay thế không giả làm người chơi trong chat. Giọng quản trò có thể tắt và phụ thuộc giọng đọc trên thiết bị.

**Chơi lại** — Xem kết quả và bàn cuối. Chủ phòng có thể đưa mọi người về phòng chờ. Chọn lại bộ bài và xác nhận sẵn sàng cho ván mới.

## English

### Quick start

**Goal** — The village hunts wolves. Wolves try to survive. The Tanner wants to be eliminated. Use your starting ability, but win or lose with your final card.

**Deal** — For 3–10 players, use the default deck or choose three more cards than players. Deal one secret card each and leave three face down in the center. Five players use eight cards.

**Custom deck** — Include at least one Werewolf. Masons come in pairs. The Insomniac needs a Robber or Troublemaker. Use up to two wolves, two Masons, three Villagers and one of each other role.

**One night** — Check your role privately and confirm. Follow the narrator. Look only at cards your ability allows. A swap never gives you another night action.

**Example swap** — An starts as Robber, swaps with Binh and sees a Werewolf. With no later swaps, An is a wolf and Binh is the Robber. Binh does not get a Robber action.

**At dawn** — Compare observations and reconstruct the swaps. Discussion is untimed. Once everyone is ready, each player secretly votes for someone else.

### Roles

The first eight roles wake in this order if included in the deck. The last three have no night action.

- **Werewolf** — Identify the other Werewolves. If you are the only wolf among players, you may peek at one center card.
- **Minion** — Identify the Werewolves. They do not learn who the Minion is.
- **Mason** — Look for the other Mason among the players.
- **Seer** — You may inspect one other player or two center cards. Switching groups clears the previous selection.
- **Robber** — You may swap your card with one other player, then look at your new card.
- **Troublemaker** — You may swap the cards of two other players without looking at them.
- **Drunk** — You must swap your card with one center card without looking at your new card.
- **Insomniac** — Check your own card after the night swaps.
- **Hunter** — No night action. If you end as the Hunter and are eliminated, your vote also eliminates its target.
- **Tanner** — No night action. If you end as the Tanner, you win by getting eliminated.
- **Villager** — No night action. Compare accounts during discussion to find the Werewolves.

### Votes & victory

**Lock your vote** — Choose another player. You can change targets until you confirm. Locked votes are revealed only after everyone has voted.

**Who is eliminated?** — If the highest count is at least two, eliminate everyone tied for first. A 2–2–0–0 vote eliminates two players. At 1–1–1 nobody is eliminated. An eliminated Hunter also eliminates their vote target.

**Village** — Check final player cards, excluding the center. The village wins if at least one wolf is eliminated, or if no player is a wolf and nobody is eliminated.

**Werewolves and Minion** — If any player ends as a wolf, the wolves and Minion win when no wolf and no Tanner is eliminated.

**No wolves in play** — If all wolves are in the center, the Minion wins if another player is eliminated and the Tanner is not. If no win condition is met, everyone loses.

**Tanner** — The Tanner wins by being eliminated. If a wolf is also eliminated, the Tanner shares victory with the village. Otherwise the Tanner wins alone.

### Local

**Set up seats** — Choose 3–10 seats with at least one human. Bots can fill the rest. Changing the seat count restores the default deck.

**Pass the device** — Only the named player should reveal their screen. Finish and hide it before passing, even without an ability. The clock advances from 22:00 to 06:00 with handoffs. There is no action deadline.

**Group discussion** — Discuss in person. Use preset questions to ask bots. Then pass the device for private confirmations and voting.

**Review the match** — Review starting and final roles, swaps and votes. Rematches keep the seats and deck. Closing the page loses the local match.

### Online

**Private room** — Use separate devices. Create a room and share the link or six-character code. Three seats use a fixed deck; four seats use Classic, More Bluffing or Solo-Wolf via the existing +/- controls; five or more allow legal free customization. Set the deck, then everyone including the host marks ready. The host starts the game.

**Two clocks** — The center shows seconds left in the current slot. The analog clock on the right runs from 22:00 to 06:00. Both freeze when play pauses.

**15 seconds per role** — Each waking role type in the deck gets 15 seconds, even if dealt to the center or confirmed early. Two wolves share one slot. Four waking types take 60 seconds excluding pauses.

**When time runs out** — Recognition completes and unused optional skills are skipped. The Drunk swaps with a random center card. The Insomniac still learns their current card.

**Reconnect** — Keep the same browser tab open. Play pauses on disconnect. After 120 seconds a bot takes the disconnected seat. Check your turn on return because bot actions stand.

**Discussion** — Chat in the room at dawn. A replacement bot does not speak for a player in chat. Narration is optional and depends on device voices.

**Rematch** — Review the results and final board. The host can return everyone to the lobby. Set the deck and mark ready for the new match.
