// css-vars.js — target "css.vars": set biến CSS lên :root (đổi màu mọi part tức thì).
// Mỗi source (id setting) là 1 layer; thu hồi 1 source không làm mất biến của source khác.
import { registerEffectHandler } from "@shared/setting/effect.js";

const layers = new Map(); // source -> { "--x": "giá trị" }
let painted = new Set();

function paint() {
  const style = document.documentElement.style;
  const merged = Object.assign({}, ...layers.values());
  painted.forEach((key) => key in merged || style.removeProperty(key));
  Object.entries(merged).forEach(([key, value]) =>
    style.setProperty(key, value),
  );
  painted = new Set(Object.keys(merged));
}

const clean = (payload) =>
  Object.fromEntries(
    Object.entries(payload ?? {}).filter(
      ([key, value]) => key.startsWith("--") && typeof value === "string",
    ),
  );

registerEffectHandler({
  target: "css.vars",
  handler: ({ source, payload }) => {
    layers.delete(source); // set lại để source vừa đổi thắng khi trùng biến
    layers.set(source, clean(payload));
    paint();
  },
  revoke: ({ source }) => {
    layers.delete(source);
    paint();
  },
});
