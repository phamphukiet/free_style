Thiết kế tính năng gợi ý code và bắt lỗi (hint)
Bản thiết kế v1 · 23/12/2026
1. Mô tả tính năng
Editor tự bắt lỗi và gợi ý sửa giống VS Code. Phân tích chạy tại máy, không gọi agent khi đang gõ.
Nhóm	Tính năng	Hiển thị
Bắt lỗi	Lỗi cú pháp, gõ sai từ khóa, tên chưa khai báo, biến không dùng	Gạch và bôi đỏ, bóng đèn sửa nhanh
Gợi ý biến	Biến trả về, biến cần khai báo	Chữ mờ, Tab để nhận
Sau khi sửa hàm	Cập nhật return, lời gọi hàm, async	Bóng đèn sửa nhanh
Hỏi AI	Khi không có luật nào sửa được	Người dùng bấm mới gọi
Ví dụ (Python):
dev plus(a, b):
    c = a + b
    return d
Vị trí	Thông báo	Gợi ý sửa
dev	Từ khóa không hợp lệ	Đổi thành def
d	d chưa được khai báo	Đổi thành c
c	c được gán nhưng không dùng	Trả về c (cùng một sửa với d)
VS Code thường chỉ làm mờ biến không dùng. Ở đây c được bôi đỏ.
Giới hạn v1:
• Đa ngôn ngữ
• Chỉ phân tích trong một file, tối đa 5.000 dòng.
• Không chắc thì im lặng. Ví dụ file có from x import * thì bỏ luật tên chưa khai báo.
• Không tự sửa code, người chọn.
2. Flow
Backend dùng web-tree-sitter: đọc được nhiều ngôn ngữ và cả code đang viết dở. Cần ghim phiên bản thư viện và grammar tương thích nhau.
Bắt lỗi
Ngừng gõ 500 ms
  → Renderer gửi { path, text, languageId, version }
  ▼  IPC hint:analyze
Backend: parse → dựng bảng scope → chạy các luật → tạo sửa nhanh
  ▼  { version, diagnostics[], fixes[] }
Renderer: version đã cũ → bỏ
          còn đúng → setModelMarkers → người dùng bấm bóng đèn → áp dụng
Nếu có lỗi cú pháp trong một hàm, chỉ báo lỗi cú pháp ở hàm đó. Riêng lỗi gõ sai từ khóa (dev) được nhận ra trước, parse thử lại với def, rồi mới chạy các luật còn lại.
Gợi ý biến
Con trỏ sau "return " hoặc ở tên chưa khai báo
  ▼  IPC hint:suggest { text, position, languageId }
Backend: lấy biến trong scope → xếp hạng (chưa dùng, khai báo gần nhất)
  ▼  { items[] } → hiện chữ mờ → Tab để nhận
Sau khi sửa hàm
Con trỏ vào hàm → backend lưu bản chụp (tham số, biến, return, async)
Ngừng gõ → so với bản chụp → có khác biệt → tạo gợi ý trong cùng file
Con trỏ rời hàm và không còn lỗi → cập nhật bản chụp
3. Use case
Mã	Tên UC	Đầu vào	Đầu ra
UC-01	Phân tích file	Nội dung, ngôn ngữ, version	Cây cú pháp, bảng scope
UC-02	Báo lỗi cú pháp và từ khóa	Cây cú pháp, danh sách từ khóa	Lỗi kèm vị trí, gợi ý từ đúng
UC-03	Báo tên chưa khai báo	Bảng scope, danh sách built-in	Lỗi, tên gần đúng để thay
UC-04	Báo biến không dùng	Bảng scope	Đánh dấu đỏ, gợi ý trả về hoặc xóa
UC-05	Áp dụng sửa nhanh	Sửa đã chọn, version	Code được sửa, Ctrl+Z hoàn tác được
UC-06	Gợi ý biến trả về	Vị trí sau return, scope	Chữ mờ chứa biểu thức trả về
UC-07	Gợi ý khai báo biến	Tên chưa khai báo, scope	Dòng khai báo để chèn
UC-08	Gợi ý sau khi sửa hàm	Bản chụp cũ, hàm mới	Danh sách chỗ cần cập nhật
UC-09	Hỏi AI	Hàm đang lỗi, thông báo lỗi	Chuyển sang luồng Vá lỗi của auto-complete
4. Cây file
Phần phân tích nằm ở editor/backend/tool/hint/. Phần hiển thị bắt buộc ở renderer, nên đặt đối xứng tại editor/frontend/tool/hint/.
modules/editor/
  backend/
    index.js                  [sửa] nạp hint nếu thư mục tồn tại
    tool/hint/                [mới]
      index.js                register()
      ipc.js                  hint:analyze, hint:suggest
      parser.js               nạp web-tree-sitter và grammar
      scope.js                dựng bảng khai báo / sử dụng
      rules/
        syntax.js             UC-02
        undefined-name.js     UC-03
        unused-variable.js    UC-04
      suggest/
        return-value.js       UC-06
        declare.js            UC-07
        change.js             UC-08, lưu bản chụp
      fixes.js                gộp sửa trùng (c và d)
  frontend/
    index.js                  [sửa] nạp hint
    tool/hint/                [mới]
      index.js                đăng ký provider
      watch.js                debounce, kiểm version
      markers.js              bôi đỏ
      quick-fix.js            bóng đèn, nút Hỏi AI
      inline.js               chữ mờ
      hint.css
src/preload/index.js          [sửa] window.api.hint
package.json                  [sửa] thêm web-tree-sitter và grammar
5. Thứ tự triển khai
1.  UC-01, UC-03, UC-04, UC-05 cho Python, chạy được ví dụ trên với def.
2.  UC-02 để bắt dev.
3.  Thêm adapter JavaScript.
4.  UC-06, UC-07.
5.  UC-08, UC-09.