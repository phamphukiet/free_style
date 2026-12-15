// preread.js
// Updates of existing files the agent forgot to read: read them now (0 LLM calls)
// so the guard sees them as known. Bad paths are left for the guard to report.

const { observe } = require("./run");
const { resolveInside } = require("../4.guard/path");
const { keyOf } = require("../4.guard/sim");
const NEEDS_READ = new Set(["update", "patch"]);

function isUnread({ action, env }) {
  if (!NEEDS_READ.has(action.op) || !action.path) return false;
  try {
    const full = resolveInside({ root: env.root, target: action.path });
    return !env.seen.has(keyOf(full));
  } catch {
    return false;
  }
}

/** @param {{ writes: object[], env: object }} args */
function preread({ writes, env }) {
  const items = writes
    .filter((action) => isUnread({ action, env }))
    .map((action) => ({ op: "read", target: action.path }));
  if (items.length > 0) observe({ items, env });
  return items.length;
}

module.exports = { preread };
