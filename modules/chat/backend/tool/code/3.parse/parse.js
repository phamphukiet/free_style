// parse.js
// Reply -> actions | chat | ask. A header line starts with "@<op>"; shape comes from the
// ops table (pairs = path + fenced block, paths = paths on the same line).

const { shapeOf } = require("../ops/table");
const { readFence, splitArgs } = require("./fence");

const HEADER = /^@([A-Za-z][\w-]*)[ \t]*(.*)$/;
const PREFIX = /^(CHAT|ASK):\s*([\s\S]*)$/i;

function readPairs({ lines, i, op, rest }) {
  const path = splitArgs(rest)[0] ?? "";
  let j = i + 1;
  while (j < lines.length && !lines[j].trim()) j++;
  const fence = readFence(lines, j);
  if (!fence) return { action: { op, path, content: null }, next: i + 1 };
  return { action: { op, path, content: fence.body }, next: fence.next };
}

const readPaths = ({ i, op, rest }) => ({
  action: { op, paths: splitArgs(rest) },
  next: i + 1,
});

const READERS = { pairs: readPairs, paths: readPaths };

function readAction({ lines, i }) {
  const [, op, rest] = HEADER.exec(lines[i]);
  const read = READERS[shapeOf(op)] ?? readPaths;
  return read({ lines, i, op, rest });
}

function scan(lines) {
  const actions = [];
  let i = 0;
  while (i < lines.length) {
    const fence = readFence(lines, i); // fenced text outside a header is ignored
    if (fence) i = fence.next;
    else if (!HEADER.test(lines[i])) i++;
    else {
      const { action, next } = readAction({ lines, i });
      actions.push(action);
      i = next;
    }
  }
  return actions;
}

/** @param {{ text: string }} args */
function parseReply({ text }) {
  const body = String(text ?? "").trim();
  const actions = scan(body.split(/\r?\n/));
  if (actions.length > 0) return { kind: "actions", actions };
  const prefixed = PREFIX.exec(body);
  if (!prefixed) return { kind: "chat", text: body };
  return { kind: prefixed[1].toLowerCase(), text: prefixed[2].trim() };
}

module.exports = { parseReply };
