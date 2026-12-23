Thiết kế tính năng AI tự động code trong editor
Bản thiết kế v1 · 23/12/2026
1. Mô tả tính năng
Người dùng bôi đen trong editor, bấm chuột phải và chọn một trong hai mục:
• AI: Tự động code: sinh code từ comment, hoặc hoàn thiện đoạn code.
• AI: Vá lỗi: sửa lỗi trong đoạn code, dùng thêm các lỗi Monaco đang gạch chân.
Hệ thống tự nhận ra loại vùng chọn:
Loại	Dấu hiệu	Tự động code	Áp dụng
comment	Mọi dòng không rỗng đều là comment	Sinh code theo mô tả	Chèn ngay bên dưới
header	Chỉ bôi dòng đầu của hàm hoặc class	Mở rộng ra cả khối rồi hoàn thiện	Xem diff rồi thay thế
block	Các trường hợp còn lại	Hoàn thiện đoạn đã bôi	Xem diff rồi thay thế
Với loại comment, mục Vá lỗi báo “Hãy chọn đoạn code cần sửa”.
Quy tắc chung:
• Dùng agent hoặc key và model đang chọn ở khung chat.
• AI chỉ sửa nội dung trong editor, không tự ghi xuống đĩa. Ctrl+Z hoàn tác được.
• Mỗi file chỉ chạy một yêu cầu tại một thời điểm.
• Khối cần xử lý tối đa 400 dòng. File trên 20.000 ký tự thì chỉ gửi phần lân cận.
Ngoài phạm vi v1: sửa nhiều file, gợi ý khi đang gõ, streaming, nút hủy.
2. Flow
Bôi đen → chuột phải → chọn "auto complete"
  │
  ├─ Nới vùng chọn thành các dòng trọn vẹn
  ├─ Phân loại: comment | header | block
  │     header → tìm điểm cuối khối (không được → báo bôi cả khối, DỪNG)
  ├─ Gom ngữ cảnh: khối đích, code xung quanh, ngôn ngữ, lỗi (nếu vá)
  ├─ Ghi nhớ versionId, hiện trạng thái “đang xử lý”
  │
  ▼  IPC auto-complete:run
Backend: dựng prompt → service llm → provider → tách code block
  │
  ▼  { ok, code } hoặc { ok:false, error }
Renderer
  ├─ Lỗi, tab đã đóng hoặc versionId đã đổi → toast, không sửa gì
  ├─ comment        → chèn dưới comment
  └─ header | block → xem diff → Chấp nhận: thay thế | Từ chối: bỏ
Tìm điểm cuối khối cho loại header
Ngôn ngữ	Cách làm
JavaScript, TypeScript	getNavigationTree của TS worker trong Monaco (cần thử trên phiên bản đang dùng)
Python	Theo mức thụt lề
Ngôn ngữ khác	Chưa hỗ trợ, yêu cầu bôi cả khối
3. Use case
Mã	Tên UC	Đầu vào	Đầu ra
UC-01	Phân loại vùng chọn	Vùng chọn, ngôn ngữ	comment, header hoặc block
UC-02	Mở rộng từ dòng đầu hàm/class	Nội dung file, vị trí dòng đầu	Phạm vi đầy đủ của khối, hoặc thông báo không xác định được
UC-03	Sinh code từ comment	Comment, ngữ cảnh file, ngôn ngữ	Code mới chèn dưới comment
UC-04	Hoàn thiện code	Khối đích, ngữ cảnh file, ngôn ngữ	Khối code hoàn chỉnh để xem trước
UC-05	Vá lỗi code	Khối đích, ngữ cảnh, danh sách lỗi (có thể rỗng)	Khối code đã sửa để xem trước
UC-06	Gọi AI và tách code	mode, code, ngữ cảnh, lựa chọn model	Chuỗi code hoặc mã lỗi
UC-07	Xem trước và quyết định	Code cũ, code mới	Áp dụng hoặc giữ nguyên
UC-08	Xử lý lỗi	Mã lỗi hoặc trạng thái file	Toast giải thích, file không đổi
Mã lỗi
Mã	Khi nào
NO_PROVIDER, NO_KEY	Chưa chọn model hoặc key ở khung chat
QUOTA_EXCEEDED, TIMEOUT	Lỗi từ provider
BAD_REPLY	Không có code block, hoặc block chưa đóng
TOO_LARGE	Khối đích vượt giới hạn
STALE	File đã đổi trong lúc chờ
4. Cây file
Vị trí editor/tool/auto-complete/, tắt được mà không ảnh hưởng editor hay chat.
modules/
  editor/
    tool/
      auto-complete/
        backend/
          index.js              register()
          ipc.js                kênh auto-complete:run
          run.js                điều phối, gọi service llm
          prompt.js             prompt cho generate / complete / fix
          extract.js            tách code từ câu trả lời
        frontend/
          index.js              đăng ký 2 mục chuột phải
          controller.js         điều phối flow
          classify.js           UC-01
          range/
            index.js            chọn cách tìm theo ngôn ngữ
            ts.js               JS, TS
            indent.js           Python
          context.js            gom code, lỗi, giới hạn kích thước
          apply.js              kiểm versionId, căn thụt lề, chèn hoặc thay
          preview/
            preview.js          cửa sổ diff
            preview.template.js
            preview.css
    backend/index.js            [sửa] nạp tool nếu thư mục tồn tại
    frontend/index.js           [sửa] nạp tool bằng import.meta.glob
    frontend/ed-editor-group/editor.js   [sửa] gọi bindActions
  chat/backend/
    service/llm.js              [mới] công bố service llm
    strategy/index.js           [sửa] đăng ký service
shared/renderer/monaco/
  actions.js                    [mới] đăng ký action cho mọi editor
src/preload/index.js            [sửa] window.api.autoComplete.run
Giao tiếp giữa các phần
• actions.js hoạt động giống bindEditor: module đăng ký action, mỗi editor tự nhận.
• auto-complete không require file của chat. Nó lấy getService({ id: "llm", needs: ["complete"] }).
• complete({ system, message }) đọc chatSelection, rồi dùng lại buildContext, resolveKey và runChat, nên vẫn qua rate limiter và timeout.
1. Thứ tự triển khai
2.  UC-03: đi hết đường từ chuột phải đến chèn code.
3.  UC-04, UC-05 và cửa sổ diff, với vùng chọn là cả khối.
4.  UC-02: JS/TS trước, Python sau.