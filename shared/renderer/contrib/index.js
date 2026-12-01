// index.js
// Contribution host: nhận effect css.sheet / ext.slot từ settings và áp vào renderer.
// Mọi thứ khóa theo source (id setting) nên thu hồi sạch khi tắt/xóa ext.
// Payload css.sheet: { sheets: { [host]: cssText } } (dựng ở main, xem surface/transform.js).
// Payload ext.slot : { slots: [{ module, slot, items }] }.

import "./scope.js";
import "./slot/slot.js";
import { registerEffectHandler } from "@shared/setting/effect.js";
import { setSheet, clearSource } from "./sheet.js";
import { setSlots, clearSlots } from "./slots.js";
import { bridgeEvents } from "./events.js";

registerEffectHandler({
  target: "css.sheet",
  handler: ({ source, payload }) => {
    clearSource({ source });
    Object.entries(payload?.sheets ?? {}).forEach(([host, css]) =>
      setSheet({ source, host, css }),
    );
  },
  revoke: ({ source }) => clearSource({ source }),
});

registerEffectHandler({
  target: "ext.slot",
  handler: ({ source, payload }) =>
    setSlots({ source, slots: payload?.slots ?? [] }),
  revoke: ({ source }) => clearSlots({ source }),
});

bridgeEvents().catch(() => {}); // preload chưa có surface/contrib → bỏ qua êm