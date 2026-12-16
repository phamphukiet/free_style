# note: chat/tool/code (flow agent-driven cho tab Explorer)

## 1. Mục tiêu và phạm vi

- Nhanh: đường chính 1 call LLM, tối đa 2 call/lượt (limiter chỉ cho 4 call/phút/key).
- Chính xác: agent tự quyết dựa trên tree, app chỉ giữ lớp guard.
- Mở rộng: thêm tính năng mới = thêm 1 dòng vào bảng OPS, không sửa vòng lặp.
- Phạm vi: chỉ chạy khi `ctx.module === "explorer"`. Ngoài Explorer, flow module-control cũ giữ nguyên, không bị sửa.

## 2. Flow tổng quát

```
[renderer] send-handler
   flush buffer dirty (registry.getConfigConsumers)
   payload += { module }
        │
        ▼
turn.js ── ctx.module === "explorer" ? ── không ──► handleCommand (cũ)
        │ có
        ▼
tool/code
   0.answer  có step confirm đang chờ?  → resume, 0 call
   1.tree    đọc workspace, 0 call
   2.loop    ask → parse → quan sát | ghi        (tối đa MAX_ROUNDS = 2)
   3.sync    broadcast "editor:fs-changed"
        │
        ▼
[renderer] sidebar reload + reload model đang mở
```

## 3. Flow chi tiết

```
workspace chưa mở?  → trả "hãy mở thư mục trước", 0 call

round = 1
LOOP:
  ask     prompt(tree + focus + OPS + rules + kết quả read trước đó)   1 call
  parse   reply → actions[]  (giữ đúng thứ tự agent viết)
  │
  ├─ chỉ có CHAT / ASK
  │     CHAT → trả nội dung, dừng
  │     ASK  → lưu step "clarify", lượt sau gộp message (như flow cũ)
  │
  ├─ không đọc được action nào → báo "không đọc được kế hoạch", không ghi gì
  │
  ├─ có action quan sát (read)                        [ưu tiên cao nhất]
  │     chạy toàn bộ read trong batch
  │     action ghi cùng batch → bỏ qua, ghi chú "chưa thấy nội dung"
  │     round < MAX_ROUNDS → nối kết quả vào message, round++, LOOP
  │     round = MAX_ROUNDS → dừng, báo "cần thêm bước đọc"
  │
  └─ chỉ có action ghi
        guard cả batch (mô phỏng trạng thái, atomic)       0 call
        sai một op → hủy cả batch, báo lý do
        có op danger (remove) → lưu step "confirm" + hiện kế hoạch, Yes/No
        không có → chạy tuần tự → báo kết quả từng op
```

Vòng cuối (round = MAX_ROUNDS) báo trong prompt: "đây là lượt cuối, chỉ được ghi hoặc trả lời, không đọc thêm".

## 4. Format phản hồi: nhiều action trong một lần

Quy ước: dòng bắt đầu bằng `@<op>` ở ngoài khối fenced là header của một action. Nội dung code nằm trong khối fenced ngay sau header, không đi qua JSON nên không lỗi escape.

````
@read src/login.js src/auth/token.js

@create src/auth/session.js
```js
...code...
```

@update src/login.js
```js
...toàn bộ file mới...
```

@remove src/old-login.js
````

Quy tắc parse:

- Mỗi header là một action. Thứ tự trong reply là thứ tự thực thi.
- `shape: paths` (read, remove): nhiều path trên một dòng hoặc nhiều dòng, cách nhau bằng khoảng trắng. Đường dẫn có khoảng trắng phải bọc `"..."`.
- `shape: pairs` (create, update): một header = một path, kèm đúng một khối fenced. Nhiều file = nhiều header. Thiếu khối fenced thì op đó lỗi.
- Văn bản ngoài header và fence bị bỏ qua, nên agent lỡ giải thích thêm cũng không hỏng.
- `CHAT:` và `ASK:` loại trừ với action. Có action thì bỏ qua CHAT/ASK. Cần lời nhắn thì để agent viết văn bản ngoài, app tự báo kết quả.
- Khối fenced dùng độ dài rào đủ lớn: file chứa ``` bên trong (như markdown) dùng rào 4 backtick, parser đã hỗ trợ độ dài rào.

## 5. Bảng OPS (điểm mở rộng duy nhất)

| Op | kind | shape | danger | Ghi chú |
|---|---|---|---|---|
| read | observe | paths | không | cắt theo ngân sách ký tự, đánh dấu truncated |
| create | write | pairs | không | không ghi đè, trùng thì đổi `login(1).js` và báo |
| update | write | pairs | không | ghi lại cả file, file phải tồn tại và đã được read |
| remove | write | paths | có | luôn qua confirm Yes/No |

Mỗi entry gồm `check` (kiểm trước), `run` (thực thi), `describe` (chuỗi kết quả). Prompt, parser, guard và confirm đều sinh từ bảng này.

Thêm tính năng mới (không đổi vòng lặp): `patch` (SEARCH/REPLACE), `move`, `list` (đọc thư mục), `search`, `run_command`. Chỉ thêm 1 entry.

## 6. Guard (thuần code, không phụ thuộc agent)

```
path     nằm trong workspace; chặn .. , .vibe , .git , node_modules , root
create   thư mục cha hợp lệ (tự tạo cha nếu chưa có, trong workspace)
update   file tồn tại và đã được read trong lượt này hoặc đã có trong batch;
         file bị truncated khi read thì từ chối ghi
remove   tồn tại, không phải root
batch    tối đa N op và M ký tự; sai một op thì không ghi gì
```

Guard chạy trên trạng thái mô phỏng: `create a` rồi `update a` trong cùng batch là hợp lệ, `remove a` rồi `update a` là lỗi.
Lỗi runtime giữa chừng (đĩa đầy, bị khóa file): dừng tại op lỗi, báo op đã xong và op chưa chạy. v1 không rollback.

## 7. Quyết định quan trọng

| # | Quyết định | Lý do | Đánh đổi |
|---|---|---|---|
| D1 | Tách `tool/code/`, gate bằng `ctx.module === "explorer"` | flow cũ tốn 2 call/lượt, bảo trì test cũ mất công | ở Explorer không còn nói được "đổi theme app"; "đổi theme sang sáng" là sửa file CSS của project |
| D2 | Bỏ route, resolve, gather. Agent nhìn tree và tự quyết | giảm call và code, tránh search từ khóa sai | prompt phình khi tree lớn, cần giới hạn |
| D3 | Không dùng JSON cho nội dung code | LLM hay sai escape khi nhét code vào chuỗi | cần parser header + fence riêng |
| D4 | Nhiều action trong một reply | gộp "tạo thư mục mới + xóa file cũ" thành 1 lượt, không cần action `move` | cần guard mô phỏng trạng thái |
| D5 | Observe ưu tiên, write cùng batch bị bỏ | chặn ghi mù khi agent chưa thấy nội dung | agent phải phát lại write ở vòng sau |
| D6 | Trần cứng 2 vòng | không chạm giới hạn 4 call/phút | tác vụ cần đọc 2 lần thì phải tách lượt |
| D7 | `update` ghi cả file ở v1 | đơn giản, chắc, đủ pass test.md | tốn token; file lớn bị từ chối. `patch` để v2 |
| D8 | Guard là lớp an toàn duy nhất, atomic trước khi ghi | agent tự quyết nên không tin đường dẫn nó sinh ra | phải tự viết path guard (module-control guard entity không dùng được) |
| D9 | Dùng lại `pending`, `outcome*`, `limiter`, `log`, `llm.ask` | ưu tiên dùng sẵn có | phụ thuộc hình dạng step hiện tại (`confirm`) |
| D10 | Remove luôn confirm, hiện cả kế hoạch | thao tác không hoàn tác | thêm 1 bước bấm |

## 8. Map test.md

```
Create file: lập trình file login
   @create src/login.js                                      1 call

Create/delete folder: từ file login lập trình thư mục login (clean structure)
   vòng 1: @read login.js
   vòng 2: @create login/... (nhiều file) [+ @remove login.js nếu được yêu cầu xóa]
   remove → confirm Yes/No                                   2 call

update: cập nhật tính năng signin
   vòng 1: @read (file agent chọn từ tree)
   vòng 2: @update                                           2 call

update (theme): đổi theme sang sáng
   kỳ vọng: sửa theme CSS/code trong project explorer, không đổi theme app
   vòng 1: @read css/theme    vòng 2: @update                2 call
```