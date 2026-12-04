modules/
├─ registry.js                        [sửa] activitybar item thêm field `module`
│
├─ chat/
│  ├─ backend/
│  │  ├─ send/
│  │  │  ├─ handle-send.js            [sửa] thêm 1 nhánh: thử command trước, CHAT thì trả luôn
│  │  │  ├─ context.js                [sửa] ctx thêm `module`, `answer`
│  │  │  ├─ run.js                    [sửa] gọi provider qua limiter
│  │  │  └─ limiter.js                [mới] 4 call/phút, hàng đợi, báo "đang chờ"
│  │  └─ command/                     [mới] toàn bộ logic lệnh
│  │     ├─ index.js                  điều phối: handleCommand({ ctx, llm })
│  │     ├─ route.js                  P1: dựng prompt + parse CHAT|ASK|NONE|[m,f,t]
│  │     ├─ resolve.js                target → ứng viên (gọi service module sở hữu)
│  │     ├─ fill.js                   P2: dựng prompt từ describeArgs, parse mảng
│  │     ├─ guard.js                  tên ∈ bus.list, argsError, danger → confirm
│  │     ├─ pending.js                RAM theo session: lượt đang chờ user trả lời ASK
│  │     └─ outcome.js                hình dạng kết quả {kind, ...} (1 nguồn duy nhất)
│  │
│  ├─ frontend/chat-panel/partial/
│  │  ├─ send/send-handler.js         [sửa] gửi `module`, xử lý kind "ask"
│  │  └─ template/ask.template.js     [mới] câu hỏi + nút chọn
│  │
│  └─ test/                           [mới]
│     ├─ _fake-llm.js                 LLM giả trả theo kịch bản
│     ├─ 1.route.test.js              parse 4 kết cục, agent bịa tên lệnh
│     ├─ 2.autosave.test.js           kịch bản "đặt auto save sau 1 phút" (2 call, 60∉options → ASK)
│     └─ 3.limiter.test.js            5 call liên tiếp → call thứ 5 phải chờ
│
├─ settings/
│  ├─ backend/
│  │  ├─ api/search.js                [mới] chấm điểm label/id/group/tags/description/aiHint
│  │  ├─ api/service.js               [sửa] thêm `search({ query, limit })`
│  │  └─ setting/command/set.js       [mới] settings.set (runIn main, arg entity)
│  └─ test/search.test.js             [mới] "đổi cỡ chữ" → editor.fontSize, "chống ánh sáng xanh" → theme
│
├─ extension/
│  ├─ backend/
│  │  ├─ index.js                     [sửa] đăng ký service "extension" { create, save }
│  │  └─ setting/command/create.js    [mới] ext.create { name, code (generated) }
│  └─ test/4.chat-create.test.js      [mới] tạo xong ext ở trạng thái TẮT
│
├─ editor/frontend/index.js           [sửa] item explorer thêm `module: "editor"`
└─ settings/frontend/index.js         [sửa] item settings thêm `module: "settings"`