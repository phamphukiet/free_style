// path.js
// The only safety layer for agent-made paths: inside the project, not protected,
// and (via realpath of the nearest existing parent) not escaping through a symlink.

const fs = require("fs");
const path = require("path");

const BLOCKED = new Set([".vibe", ".git", "node_modules"]);

const lower = (p) => p.toLowerCase();
const inside = ({ child, parent }) =>
  lower(child).startsWith(lower(parent) + path.sep);

function nearestReal(full) {
  let current = full;
  while (!fs.existsSync(current)) current = path.dirname(current);
  return fs.realpathSync(current);
}

function assertSafe({ base, full, target }) {
  if (!inside({ child: full, parent: base }))
    throw new Error(`Path is outside the project: ${target}`);
  const hit = path
    .relative(base, full)
    .split(path.sep)
    .find((part) => BLOCKED.has(lower(part)));
  if (hit) throw new Error(`Path is protected (${hit}): ${target}`);
}

/** @param {{ root: string, target: string }} args  @returns absolute path or throws */
function resolveInside({ root, target }) {
  const base = path.resolve(root);
  const full = path.resolve(base, String(target ?? ""));
  assertSafe({ base, full, target });
  const real = nearestReal(full);
  const realBase = fs.realpathSync(base);
  const same = lower(real) === lower(realBase);
  if (!same && !inside({ child: real, parent: realBase }))
    throw new Error(`Path escapes the project: ${target}`);
  return full;
}

const relOf = (root, full) =>
  path.relative(root, full).split(path.sep).join("/");

module.exports = { BLOCKED, resolveInside, relOf };
