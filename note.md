route → cmd → resolve
   ├─ 1 hit ───────────────► fill → guard → run
   └─ 0 hoặc N ────────────► [probe ext: ≤5 gần khớp]
                                 │
                                 ▼
                      "Ý bạn là gì?"
                      [ứng viên 1] [ứng viên 2] ... [Tạo extension mới] [Hủy]
                                 │
              bấm ứng viên ──► chooseAction (LLM) → fill → run
              bấm Tạo mới  ──► createExtension
              bấm Hủy      ──► dừng