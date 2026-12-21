# Đánh giá và đề xuất thiết kế lại UI

Tôi coi chat là chuẩn thiết kế (token có fallback, hoạt ảnh gõ tôn trọng `prefers-reduced-motion`, composer bo tròn, khoảng cách nhất quán). Hướng đi là rút "ngôn ngữ chat" ra làm hệ thống chung, rồi kéo các phần khác về cùng ngôn ngữ đó.

## 1. Vấn đề → Đề xuất

### A. UI biến đổi khó chịu

| Vấn đề | Đề xuất |
|---|---|
| Right sidebar và panel đổi `display none ↔ flex`, vùng editor giật cứng, Monaco phải relayout đột ngột | Chuyển động 120–150ms cho width/height. Cần đo thực tế vì Monaco có `automaticLayout` nên animate từng frame có thể nặng. |
| Đổi tab activitybar thì sidebar và editor mount/unmount, mất trạng thái và nháy | Giữ view đã mount, chỉ ẩn/hiện. Thêm fade ngắn khi đổi. |
| `map` danh sách tree không có key. Sau khi xoá hoặc đổi tên, state `expanded/children` bị gán nhầm sang item khác | Dùng `repeat` với key là `path`. Đây là bug thật, không chỉ là chuyện thẩm mỹ. |
| `confirm()`/`alert()` native chặn luồng, làm mất focus input trong Electron | Dialog nội bộ qua CustomEvent, kết quả báo lỗi dùng toast có sẵn. |
| Context menu không giới hạn vị trí nên tràn ra ngoài cửa sổ, và hiện ra không có chuyển động | Giới hạn theo viewport, thêm pop-in nhẹ. |
| Toast xuất hiện/biến mất tức thì | Thêm enter/exit và phân loại info/error/success. |

### B. Thiếu trạng thái chờ

```
Boot:   cửa sổ trống → icon activitybar hiện lẻ tẻ → sidebar nhảy vào
Sidebar: "Chưa mở thư mục" nháy lên rồi mới ra cây (restoreLastFolder bất đồng bộ)
Keys / Agents / Chat: danh sách rỗng, hiện "Chưa có…" rồi mới đầy
Monaco: lần mở file đầu tiên là vùng trống vài trăm ms
Tree: mở thư mục không có chỉ báo tải
```

Đề xuất 3 thành phần dùng chung (spinner, skeleton, dialog), mỗi cái nhỏ và đúng mô hình 3 file:

- **Boot**: giữ cửa sổ ở trạng thái đang khởi động (splash tối giản), khi module nạp xong thì fade-in một lần.
- **Trạng thái 3 pha** cho mọi danh sách: `loading` → `empty` → `data`. Hiện `empty` chỉ sau khi tải xong, nên hết nháy "Chưa có…".
- **Hiện chỉ báo trễ khoảng 200–300ms**, tránh nháy với thao tác nhanh. Giữ chiều cao tối thiểu để không dịch layout.
- **Monaco**: skeleton ở vùng editor đến khi `mountEditor` xong.

### C. Chưa chuyên nghiệp / thiếu nhất quán

- **Ba hệ biến màu lẫn nhau**: `--bg-*`/`--text-*`, `--chat-panel-*`, và `--text-normal`/`--bg-modifier-hover` ở modules/api. Hai biến cuối tôi không thấy định nghĩa trong context nên có thể đang rơi về giá trị mặc định. Hai form (api dùng inline style, agent dùng `ag-*`) trông như hai app khác nhau.
- **Màu hard-code** (`#007acc`, `#10a37f`, `#d9534f`...) rải rác, khó đổi theme.
- **Bug CSS/template**: `.tree-row` luôn có nền hover. Chuỗi class có dấu `"` thừa nên `cut` không bao giờ áp dụng. `.tab-close-btn` và `.tab-label` không có style trong css đã thấy, nên nút đóng tab rất có thể hiện kiểu nút mặc định trình duyệt.
- **Icon không đồng bộ**: glyph chữ (`⊞`, `×`, `+`) trộn với lucide.
- **Statusbar** hiển thị dữ liệu giả (`main`, `JavaScript`, `Ln 1, Col 1`). Nên nối dữ liệu thật hoặc ẩn đi.
- **Chưa có** splitter kéo được (sidebar, right sidebar, panel đều cố định), `focus-visible` và tooltip.

## 2. Kiến trúc đề xuất

```
workbench.css :root  ← MỘT nơi định nghĩa token (màu, spacing, radius, motion)
        │   biến CSS xuyên Shadow DOM
        ▼
mọi part/module đã có fallback var(--x, #hex) → tự theo, không phải sửa hàng loạt

shared/renderer/ui/   (dùng chung, module không gọi nhau)
  ├─ spinner / skeleton
  └─ dialog (confirm qua CustomEvent)
```

Lệch về rủi ro: vì chuỗi fallback đã có sẵn ở hầu hết part, gom token về một chỗ là bước rẻ nhất mà đổi được toàn bộ cảm giác. Tuy nhiên nếu theme hiện đi qua `surface.vars` hoặc setting thì cần đảm bảo token mới không bị ghi đè sai chỗ. Phần này cần xem file định nghĩa theme, hiện không có trong context.