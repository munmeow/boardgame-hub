# Chỉnh sửa thẻ Gemstone Dynasty / Editing the deck

| File | Số thẻ / Count |
|---|---:|
| [tier1.json](tier1.json) | 40 |
| [tier2.json](tier2.json) | 30 |
| [tier3.json](tier3.json) | 20 |

Mỗi thẻ là một object JSON độc lập. Sửa trực tiếp trên nhánh `preview/astral-dominion` hoặc tạo nhánh riêng để thử nghiệm. Không cần sửa engine.ts. / Each card is independent; edit its JSON and rebuild to apply.

- `id`: giữ nguyên mã định danh; cũng xác định biểu tượng thẻ. / Stable ID, do not change.
- `tier`: giữ nguyên cấp theo tên file (1–3). / Keep the tier matching the file.
- `name`: tên thẻ / Card name.
- `bonus`: mã đá quý thưởng vĩnh viễn, chọn một trong các mã dưới đây. / Permanent discount color.
- `points`: điểm chiến thắng / Victory points (nonnegative integer).
- `cost`: chi phí theo từng màu, số nguyên không âm; giữ đủ 5 mã, dùng 0 nếu không cần màu đó. / Five nonnegative integer costs, including zeros.

| Mã / Key | Đá quý / Gem |
|---|---|
| diamond | Kim cương (trắng) / Diamond |
| ruby | Hồng ngọc (đỏ) / Ruby |
| sapphire | Lam ngọc (xanh dương) / Sapphire |
| emerald | Ngọc lục bảo (xanh lá) / Emerald |
| onyx | Onyx (đen) / Onyx |
| gold | Vàng / Gold (chỉ dùng khi thanh toán, không khai báo trong thẻ) |

Ví dụ / Example:

```json
{
  "id": "S1-0-0",
  "name": "Valmont Quarry",
  "tier": 1,
  "bonus": "diamond",
  "points": 0,
  "cost": {
    "diamond": 1,
    "ruby": 1,
    "sapphire": 1,
    "emerald": 0,
    "onyx": 0
  }
}
```

Không thêm vàng (`gold`) vào `cost` hoặc `bonus`: vàng vẫn là đá thay thế khi tính thanh toán. Giữ số thẻ 40/30/20 và mã ID duy nhất. Chi phí Level 1 giữ nguyên; Level 2 và Level 3 sử dụng cấu hình mới do người dùng cung cấp. Mỗi màu có 8/6/4 thẻ; phân bố điểm PV theo cấp là 7/1 thẻ (0/1 PV), 2/3/1 thẻ (1/2/3 PV), 1/2/1 thẻ (3/4/5 PV). Thay đổi thông số có thể ảnh hưởng cân bằng; cần thử chơi lại. / Keep deck sizes and IDs; gold is handled by the engine as a wildcard. Balance changes require playtesting.

Sau khi commit, Preview được build lại; bắt đầu ván mới để sử dụng dữ liệu mới. / Commit and wait for the preview build, then start a new game.

## Quý tộc / Nobles
[nobles.json](nobles.json) chứa 10 quý tộc theo thứ tự danh sách cấu hình. `points` là PV thưởng (hiện tại 3 mỗi quý tộc); `cost` là số thẻ phát triển đã sở hữu theo màu bonus, không phải đá quý trên tay. Giữ nguyên ID và đủ năm màu. / Noble requirements count permanent development bonuses, not tokens; retain IDs and all five color fields.
