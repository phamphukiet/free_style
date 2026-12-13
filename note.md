# module-control: thiết kế cuối
## 1. Mục tiêu

- Giảm bước trung gian, prompt gọn.
- Pass toàn bộ `test.md` khi dùng app.
- Module mới (vd `rule`) chen vào mà không sửa flow.
- `extension` là lựa chọn cuối (fallback), không xuất hiện ở lượt route thường.

## 2. Quyết định đã chốt

| # | Quyết định |
|---|---|
| 1 | Route chỉ có một hình đầu ra: `["module","action","target"]`  |
| 2 | `target` = tính năng người dùng nhắc (1-3 từ khóa EN). Ví dụ "switch theme to dark" → `["settings","set","theme"]`. |
| 3 | Bỏ `[target: setting]`, `label`, `aliases` khỏi prompt; ngữ nghĩa nằm ở tên action và ví dụ. |
| 4 | Prompt route sinh động từ `bus.list()`; mỗi command tự khai 1 ví dụ (`example`). Thêm module = thêm file command, không sửa RULES. |
| 5 | Bộ action chung, một nguồn duy nhất: `create \| update \| remove \| enable \| set \| read`. `defineCommands` kiểm tên action thuộc bộ này. |
| 6 | Fallback là lượt route thứ hai với prompt riêng, chỉ xuất hiện lúc fallback; nằm trong folder `fallback/`. |
| 7 | Ở fallback, agent tự hoàn thiện `["extension", action, target]`, không cố định `create`. |
| 8 | Fallback được kích hoạt khi: route trả `NONE`, hoặc resolve trả `empty`/`unavailable`. |
| 9 | Settings và extension tách bạch: mỗi module sở hữu action, handler và dữ liệu riêng. Việc gộp chỉ ở giao diện (`registerSettingsPage`). |
| 10 | Action của extension: `create`, `update` (chỉ sửa code), `remove` (danger), `enable`, `set` (đổi tham số do ext khai báo). |
| 11 | `set` của extension ghi qua `usecases.setValue`, không đi qua settings engine; `settings.set` của chat không chạm tham số của ext (một nguồn ghi). |
| 12 | Với ext: ưu tiên `set` khi danh sách tham số trong candidate phủ yêu cầu; không có tham số phù hợp mới `update` code. |
| 13 | Bỏ `rescue`, `rescue-ask`, `chooseAction` (+1 call). |
| 14 | action set nhận mảng giá trị [key, value]

## 3. Sơ đồ tổng

```
message(EN)
   │
   ▼
┌───────────┐  step + answer   ┌──────────┐
│ 0.answer  │─────────────────►│  resume  │──► 4.guard ─► 5.act
└─────┬─────┘                  └──────────┘
      │ tin mới
      ▼
┌───────────┐  CHAT / ASK ─────────────────────────► Outcome
│ 1.route   │
│  1 call   │  ["module","action","target"]
└─────┬─────┘                               NONE
      ▼                                       │
┌───────────┐  empty / unavailable            │
│ 2.resolve │─────────────────────────────────┤
│  0 call   │                                 ▼
└─────┬─────┘                         ┌───────────────┐
      │ ok                            │  FALLBACK     │ route lần 2 (1 call)
      ▼                               │  fallback/    │ module = extension
┌───────────┐                         └───────┬───────┘
│ 3.fill    │◄────────────────────────────────┘
│  1 call   │   (create: xác nhận Yes/No trước;
└─────┬─────┘    set/update/remove/enable: quay lại 2.resolve với extension)
      ▼
┌───────────┐     ┌───────────┐
│ 4.guard   │────►│ 5.act     │──► Outcome → ChatReply
└───────────┘     └───────────┘
```

## 4. Chi tiết từng bước

### 0.answer (không đổi)
```
pending.take(sessionId)
  step clarify        → ghép message cũ + mới → sang 1
  step + answer       → resume → 4/5
  không có            → sang 1
```
`resume` bỏ nhánh `rescue`, `action`.

### 1.route, lượt thường
```
IN  system:
  Reply ONE of:
    CHAT:<answer>                  ordinary conversation
    ASK:<question>                 need more info
    NONE                           no listed module can do it
    ["module","action","target"]   a listed module fits
  action: one of the shared set (create|update|remove|enable|set|read)
  target: the feature the user names, 1-3 English keywords

  Modules (active tab first):
    settings   set
    rule       set remove                  ← module mới chỉ thêm dòng này
  Examples (từ trường `example` của từng command):
    "switch theme to dark"  -> ["settings","set","theme"]
    "remove the lint rule"  -> ["rule","remove","lint"]
OUT CHAT: | ASK: | NONE | ["module","action","target"]
```
- `extension` và `creator` không xuất hiện ở lượt này.
- Tên module/action sai → retry 1 lần kèm notice (giữ `pick.js`).

### 2.resolve
```
IN  ["module","action","target"]
     │
     ▼ entitySearch của module (0 call)
     ├─ ok ──────────► candidates[] → 3.fill
     ├─ empty ───────┐
     ├─ unavailable ─┼──► FALLBACK
     └─ NONE (từ 1) ─┘
```
Chỉ còn hai kết cục: `ok` hoặc fallback.

### fallback/ (chỉ lúc fallback)
```
IN  system:
  No built-in module can do this. Use extension. Reply ONE line:
    ["extension","action","target"]
  action: create | update | remove | enable | set
  Existing extensions: auto-save, theme-pack, ...   (tên ngắn, tối đa ~20)
  Rules:
    target names an existing extension -> set | update | remove | enable
    prefer set when its listed parameters cover the request; else update (code)
    otherwise create, target = a short title you choose
  Examples:
    "turn off auto save"        -> ["extension","enable","auto-save"]
    "change auto save to 5 min" -> ["extension","set","auto-save"]
    "add a theme color picker"  -> ["extension","create","theme-color-picker"]
OUT ["extension","action","target"]
```
- `create` → hỏi xác nhận "Create an extension?" (Yes/No) → fill → run.
- Các action còn lại → `2.resolve` với module = extension → 3 → 5.
- Fallback đọc module có cờ `fallback: true` trong command, không gọi cứng tên `extension`.

### otherwise/ (khi lệnh đã chọn không chạy được)
Tái sử dụng cho mọi module, không biết tên module/action nào, không cần cờ trên command.
Cùng khuôn với `fallback/`: một lượt route phụ với prompt riêng.

```
TRIGGER  4.guard báo lỗi args (VD set: fill trả null / key không khai báo)
         → gọi otherwise thay vì báo lỗi thẳng

IN  pool = lệnh CÙNG module với lệnh vừa lỗi
           trừ chính nó, trừ creator, trừ lệnh đã thử (step.tried)
    pool rỗng → báo lỗi như cũ (hết đường)
    system:
      "<module>.<action>" could not run: <reason>.
      Pick another action of module "<module>" that can do the request.
      Reply ONE JSON line: ["<module>","action","target"]  or  NONE
      Actions:
        <name>: <label>            (từ pool)
      Examples: (từ trường example của pool)
OUT ["module","action","target"] | NONE
     │
     ├─ NONE / tên sai (pickRoute retry 1 lần) ─► báo lỗi như cũ
     └─ cmd ─► hỏi Yes/No: "<label> instead?"   (stash step "otherwise")
                  ├─ No  ─► Cancelled
                  └─ Yes ─► 2.resolve ─► 3.fill ─► 4.guard ─► 5.act
                            (tried += lệnh vừa lỗi: không lặp vô hạn)
```

- Gọi qua `pickRoute({ build })`, đúng cách `fallback/` đang dùng, nên không viết thêm cơ chế retry.
- Ngữ nghĩa "khi nào dùng cái nào" nằm ở `label` của command (VD update: "only when no declared parameter fits"), không nằm trong code.
- Bước xác nhận Yes/No luôn có, vì lệnh thay thế có thể đổi nhiều hơn lệnh gốc (VD sửa code thay vì đổi tham số).

### 3.fill
```
IN  "n. key: type - note" + Candidates + detail(code ≤4000) + Format + guide[]
OUT [v1,v2,...]  (+ ```js ...``` cho biến generated)  |  ASK:<q>
    → args { id | name | code | key | value | enabled }
```
Giữ nguyên. `castValue` ép boolean (`true/false/on/off/yes/no/1/0`).

### 4.guard / 5.act
```
4.guard  argsError + id ∈ candidates + value ∈ options
5.act    danger → confirm Yes/No · giá trị ngoài options → askChoice
         còn lại → bus.run(module, action, args) → Outcome
```

## 5. Ngữ nghĩa action theo module

```
settings  : set                               đổi giá trị 1 setting của app
extension : create | update | remove | enable | set
              set    = đổi tham số do ext tự khai báo → usecases.setValue
              update = sửa code, chỉ khi không có tham số phù hợp
```

Quyết định `set` / `update` cho extension:
```
candidate extension mang: detail(code) + danh sách tham số
  tham số khớp yêu cầu ─► set
  không khớp           ─► update (fill sinh khối ```js)
```

## 7. Chống hard code

| Chỗ hiện hard code | Thay bằng |
|---|---|
| Câu ngoại lệ "settings.set only…", "extension…" trong RULES | Xóa; ngữ nghĩa ở tên action + ví dụ |
| Ví dụ route trong prompt | Mỗi command khai `example`, prompt gom từ `bus.list()` |
| Tên `extension` trong `creatorOf`/fallback | Cờ `fallback: true` trên command |
| Tập action rải rác | `shared/command/actions.js` |
| Chuỗi người dùng | Gom ở `present.js` (EN) |

## 9. Giao diện (không đụng backend)

```
Settings sidebar:  Appearance | Syntax | ─── | Extension
                   (nhóm của settings)        (registerSettingsPage, đã có)
```
