// tree.js
// Project tree as indented text. Over budget -> cut by depth, never mid-line.

const fs = require("fs");
const path = require("path");
const { BLOCKED } = require("../4.guard/path");

const IGNORE = new Set([...BLOCKED, "dist", "build", "out", ".DS_Store"]);
const BUDGET_CHARS = 6000;
const MAX_DEPTH = 6;
const MAX_ENTRIES = 50;

const dirsFirst = (a, b) =>
  Number(b.isDirectory()) - Number(a.isDirectory()) ||
  a.name.localeCompare(b.name);

function listDir({ dir, ignore }) {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => !ignore.has(entry.name))
      .sort(dirsFirst);
  } catch {
    return [];
  }
}

function nodeLines({ entry, dir, depth, limit, ignore }) {
  const pad = "  ".repeat(depth);
  if (!entry.isDirectory()) return [`${pad}${entry.name}`];
  const head = `${pad}${entry.name}/`;
  if (depth + 1 >= limit) return [head];
  const sub = path.join(dir, entry.name);
  return [head, ...render({ dir: sub, depth: depth + 1, limit, ignore })];
}

function render({ dir, depth, limit, ignore }) {
  const entries = listDir({ dir, ignore });
  const lines = entries
    .slice(0, MAX_ENTRIES)
    .flatMap((entry) => nodeLines({ entry, dir, depth, limit, ignore }));
  if (entries.length > MAX_ENTRIES)
    lines.push(
      `${"  ".repeat(depth)}...(+${entries.length - MAX_ENTRIES} more)`,
    );
  return lines;
}

/** @param {{ root: string, budgetChars?: number, maxDepth?: number, ignore?: Set<string> }} args */
function buildTree({
  root,
  budgetChars = BUDGET_CHARS,
  maxDepth = MAX_DEPTH,
  ignore = IGNORE,
}) {
  const head = `${path.basename(root)}/`;
  for (let limit = maxDepth; limit >= 1; limit--) {
    const body = render({ dir: root, depth: 1, limit: limit + 1, ignore }).join(
      "\n",
    );
    if (body.length > budgetChars) continue;
    const note = limit < maxDepth ? "\n...(deeper levels hidden)" : "";
    return `${head}\n${body || "  (empty)"}${note}`;
  }
  return `${head}\n  ...(too large, use @read on paths you know)`;
}

module.exports = { buildTree };
