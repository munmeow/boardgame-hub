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
    "diamond": 0,
    "ruby": 1,
    "sapphire": 1,
    "emerald": 0,
    "onyx": 1
  }
}
```

Không thêm vàng (`gold`) vào `cost` hoặc `bonus`: vàng vẫn là đá thay thế khi tính thanh toán. Giữ số thẻ 40/30/20 và mã ID duy nhất. Các thẻ ban đầu giữ nguyên thông số của bản demo trước. Thay đổi thông số có thể ảnh hưởng cân bằng; cần thử chơi lại. / Keep deck sizes and IDs; gold is handled by the engine as a wildcard. Balance changes require playtesting.

Sau khi commit, Preview được build lại; bắt đầu ván mới để sử dụng dữ liệu mới. / Commit and wait for the preview build, then start a new game.
