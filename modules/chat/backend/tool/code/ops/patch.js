// patch.js
// Partial edit of a fully read file. check computes the new text against the simulated
// state (so create+patch and patch+patch in one batch work); run only writes it.

const fs = require("fs");
const { parseBlocks } = require("../3.parse/blocks");
const { applyBlocks } = require("../4.guard/apply-blocks");

function precheck({ item, sim }) {
  if (item.content == null) return `${item.target}: needs a fenced code block`;
  if (!sim.exists(item.full)) return `${item.rel} does not exist`;
  if (!sim.known(item.full)) return `${item.rel} must be read in full first`;
  return null;
}

const patch = {
  kind: "write",
  shape: "pairs",
  danger: false,
  usage: "<path>  (+ fenced block of patch blocks)",
  doc: "edit part of a fully read file with REPLACE / AFTER / BEFORE blocks (see patch rules).",
  check: ({ item, sim }) => {
    const early = precheck({ item, sim });
    if (early) return early;
    const parsed = parseBlocks({ body: item.content });
    if (!parsed.ok) return `${item.rel}: ${parsed.error}`;
    const out = applyBlocks({
      text: sim.text(item.full),
      blocks: parsed.blocks,
    });
    if (!out.ok) return `${item.rel}: ${out.error}`;
    item.next = out.text;
    return null;
  },
  apply: ({ item, sim }) => sim.setText({ full: item.full, text: item.next }),
  run: ({ item }) => {
    fs.writeFileSync(item.full, item.next, "utf-8");
    return `Patched ${item.rel}`;
  },
};

module.exports = { patch };
