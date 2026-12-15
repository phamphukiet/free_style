// write.js
// Ops that change files. check = validate against simulated state, apply = update that
// state, run = touch the disk. Called in that order; run only after the WHOLE plan passed.

const fs = require("fs");
const path = require("path");
const { relOf } = require("../4.guard/path");

function uniqueFull({ full, sim }) {
  const { dir, name, ext } = path.parse(full);
  let next = full;
  for (let n = 1; sim.exists(next); n++)
    next = path.join(dir, `${name}(${n})${ext}`);
  return next;
}

const needBlock = (item) =>
  item.content == null ? `${item.target}: needs a fenced code block` : null;

function updatable({ item, sim }) {
  if (!sim.exists(item.full)) return `${item.rel} does not exist`;
  if (!sim.known(item.full)) return `${item.rel} must be read in full first`;
  return null;
}

const create = {
  kind: "write",
  shape: "pairs",
  danger: false,
  usage: "<path>  (+ fenced block)",
  doc: "new file with the block as content; never overwrites (a taken name gets (1), (2)...).",
  check: ({ item }) => needBlock(item),
  apply: ({ item, sim }) => {
    item.final = uniqueFull({ full: item.full, sim });
    sim.set({ full: item.final, exists: true });
    sim.setText({ full: item.final, text: item.content });
  },
  run: ({ item, env }) => {
    fs.mkdirSync(path.dirname(item.final), { recursive: true });
    fs.writeFileSync(item.final, item.content, {
      encoding: "utf-8",
      flag: "wx",
    });
    return `Created ${relOf(env.root, item.final)}`;
  },
};

const update = {
  kind: "write",
  shape: "pairs",
  danger: false,
  usage: "<path>  (+ fenced block)",
  doc: "replace an existing, fully read file with the COMPLETE new content.",
  check: ({ item, sim }) => needBlock(item) ?? updatable({ item, sim }),
  apply: ({ item, sim }) => {
    sim.set({ full: item.full, exists: true });
    sim.setText({ full: item.full, text: item.content });
  },
  run: ({ item }) => {
    fs.writeFileSync(item.full, item.content, "utf-8");
    return `Updated ${item.rel}`;
  },
};

const remove = {
  kind: "write",
  shape: "paths",
  danger: true,
  usage: "<path> [<path>...]",
  doc: "delete files or folders (the user confirms first).",
  check: ({ item, sim }) =>
    sim.exists(item.full) ? null : `${item.rel} does not exist`,
  apply: ({ item, sim }) => sim.set({ full: item.full, exists: false }),
  run: ({ item }) => {
    fs.rmSync(item.full, { recursive: true, force: true });
    return `Removed ${item.rel}`;
  },
};

module.exports = { create, update, remove };
