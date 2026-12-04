modules/
├─ registry.js                        [sửa] activitybar item thêm field `module`
│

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