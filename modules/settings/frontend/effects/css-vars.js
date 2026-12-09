// css-vars.js — target "css.vars": set CSS variables on :root.
// Each source (setting id) is one layer. Extension layers are painted above module layers.
import { registerEffectHandler } from "@shared/setting/effect.js";

const layers = new Map(); // source -> { origin, vars }
const RANK = { extension: 1 };
let painted = new Set();

function paint() {
  const style = document.documentElement.style;
  const ordered = [...layers.values()].sort(
    (a, b) => (RANK[a.origin] ?? 0) - (RANK[b.origin] ?? 0),
  );
  const merged = Object.assign({}, ...ordered.map((layer) => layer.vars));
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
  handler: ({ source, origin, payload }) => {
    layers.delete(source);
    layers.set(source, { origin, vars: clean(payload) });
    paint();
  },
  revoke: ({ source }) => {
    layers.delete(source);
    paint();
  },
});
