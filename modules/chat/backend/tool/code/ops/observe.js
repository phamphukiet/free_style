// observe.js
// Ops that only look. Adding one = adding an entry; prompt, parser and runner follow.

const fs = require("fs");
const { resolveInside, relOf } = require("../4.guard/path");
const { keyOf } = require("../4.guard/sim");

const READ_LIMIT = 20_000; // chars per file

function block({ rel, text, full, env }) {
  if (text.length <= READ_LIMIT) {
    env.seen.add(keyOf(full)); // read in full: update is allowed
    return `=== ${rel} ===\n${text}`;
  }
  return `=== ${rel} ===\n${text.slice(0, READ_LIMIT)}\n...(truncated)`;
}

const read = {
  kind: "observe",
  shape: "paths",
  danger: false,
  usage: "<path> [<path>...]",
  doc: `show file contents; files over ${READ_LIMIT} chars are cut and cannot be updated.`,
  run: ({ item, env }) => {
    const full = resolveInside({ root: env.root, target: item.target });
    const rel = relOf(env.root, full);
    if (!fs.statSync(full).isFile()) return `=== ${rel} ===\n(not a file)`;
    const text = fs.readFileSync(full, "utf-8");
    return block({ rel, text, full, env });
  },
};

module.exports = { read };
