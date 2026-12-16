# note: chat/tool/module-control cho agent và api

## 1. Mục tiêu

- Quản lý agent và API key bằng chat, lệnh chỉ dùng tên, không lộ id.
- Tái dùng khung module-control: không sửa vòng lặp, mỗi module chỉ thêm 2 file.
- Giới hạn: tối đa 2 call LLM/lượt (limiter 4 call/phút/key).

## 2. Cơ chế vận hành

```
chat ─► turn.js ─► handleCommand
         route (module + action)            1 call
         fill  (args theo schema)           1 call
         resolve (tên → candidate, 0 call)  entity.search
         act   (handler)                    0 call
```

Quy ước tên:

```
tham số entity  = tên đúng như user gõ (schema: { type:"string", entity:"agent" })
resolver        = createEntitySearch → candidate { id, label }
id              = chỉ tồn tại sau resolve, handler nhận id, LLM không bao giờ thấy
label key       = "<Provider> · <tên>"  (khớp UI header, phân biệt key trùng tên)
```

## 3. Lệnh đầu vào

```
AGENT  (entity: agent, key)
  create[name, key?]                 key = tên key, bỏ trống → handler chọn 1 key
  update[target, changes: pairs]     [["key","random"|<tên key>], ["name",<tên mới>]]
  remove[target]                     danger → confirm
  read[target?]       bỏ trống → liệt kê tất cả (onEmpty:"list", có sẵn); Có tên   → chi tiết: tên, provider · key, model

API  (entity: key, provider)
  create[provider, name, value]
  update[changes: pairs]             [[<tên key>, <tên mới>], ...]
  remove[target]                     danger → confirm
  read[target?]       bỏ trống → liệt kê key theo provider; có tên   → chi tiết 1 key
```

## 4. Flow theo test

```
chat-agent
T1 "tạo agent tạo bài test"
   fill     create[name:"Test Writer"]          LLM chỉ đặt tên
   act      key rỗng → key.list → chọn 1 (code) → save {name, providerId, keyId}
   kỳ vọng  tên phù hợp, providerId/keyId không rỗng

T2 "agent dev dùng key khác"
   fill     update[target:"dev", changes:[["key","random"]]]
   resolve  agent "dev"
   act      key.list − key hiện tại → random (code) → save {providerId, keyId, model:""}
   kỳ vọng  keyId đổi, model reset (model thuộc provider cũ)

T3 "xóa agent test"
   fill     remove[target:"test"]
   resolve  agent "test"
   act      danger → confirm Yes/No → store.remove
   kỳ vọng  agent test mất, "manager" bị chặn sẵn

chat-api
T4 "thêm key gemini, key = ..."
   fill     create[provider:"gemini", name, value]
   resolve  provider "gemini" (registry providers)
   act      validateKey ─ok─► credentials:save
   kỳ vọng  key mới trong kho

T5 "đổi tên các key theo số thứ tự"
   resolve  key.search({ all:true }) → danh sách label đưa vào prompt (không kèm value)
   fill     update[changes:[["Gemini · A","Gemini 1"],["OpenAI · B","OpenAI 1"],...]]
   act      handler đổi label → id (code), lặp credentials:save {id, name mới, value giữ nguyên}
   kỳ vọng  tên đổi, value không đổi

T6 "xóa key X"
   fill     remove[target:"X"]
   resolve  key "X" (trùng nhiều → ASK kèm option label)
   act      danger → confirm → credentials:delete
   kỳ vọng  mất khỏi app, KHÔNG gọi API nhà cung cấp
```

## 5. Tái dùng / thêm mới

```
Tái dùng:  expose, createEntitySearch, candidate, defineCommands + ACTIONS,
           pairs, danger → confirm, pending.stash, agent.store, credentials:*,
           validateKey, listAll (all:true)