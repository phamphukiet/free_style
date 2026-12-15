// apply-blocks.js
// Pure: apply blocks to text, one after another. Anchor must match exactly 1 place
// (whole lines; trailing spaces and CRLF/LF are ignored). Any error -> nothing applied.

const EOL = /\r?\n/;
const norm = (line) => line.trimEnd();
const preview = (anchor) => JSON.stringify(anchor[0].slice(0, 60));

const SPLICE = {
  replace: ({ at, size }) => ({ start: at, drop: size }),
  after: ({ at, size }) => ({ start: at + size, drop: 0 }),
  before: ({ at }) => ({ start: at, drop: 0 }),
};

function findAll({ lines, anchor }) {
  const hits = [];
  for (let i = 0; i + anchor.length <= lines.length; i++)
    if (anchor.every((line, k) => norm(lines[i + k]) === norm(line)))
      hits.push(i);
  return hits;
}

function atEdge({ lines, kind, added }) {
  if (kind === "replace") return { error: "REPLACE needs a non-empty anchor" };
  return {
    lines: kind === "after" ? [...lines, ...added] : [...added, ...lines],
  };
}

function applyOne({ lines, block }) {
  const anchor = block.anchor === "" ? [] : block.anchor.split(EOL);
  const added = block.text === "" ? [] : block.text.split(EOL);
  if (anchor.length === 0) return atEdge({ lines, kind: block.kind, added });
  const hits = findAll({ lines, anchor });
  if (hits.length === 0)
    return { error: `anchor not found: ${preview(anchor)}` };
  if (hits.length > 1)
    return {
      error: `anchor matches ${hits.length} places, add context lines: ${preview(anchor)}`,
    };
  const { start, drop } = SPLICE[block.kind]({
    at: hits[0],
    size: anchor.length,
  });
  return {
    lines: [...lines.slice(0, start), ...added, ...lines.slice(start + drop)],
  };
}

/** @param {{ text: string, blocks: object[] }} args */
function applyBlocks({ text, blocks }) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const ended = text === "" || /\r?\n$/.test(text);
  let lines = text === "" ? [] : text.replace(/\r?\n$/, "").split(EOL);
  for (const [i, block] of blocks.entries()) {
    const out = applyOne({ lines, block });
    if (out.error) return { ok: false, error: `block ${i + 1}: ${out.error}` };
    lines = out.lines;
  }
  const body = lines.join(eol);
  return { ok: true, text: ended && body ? body + eol : body };
}

module.exports = { applyBlocks };
