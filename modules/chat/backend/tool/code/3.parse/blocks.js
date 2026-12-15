// blocks.js
// Patch body -> blocks. Markers stand alone on a line:
//   "<<< REPLACE|AFTER|BEFORE"  anchor  "==="  new text  ">>>"

const OPEN = /^<{3,}\s*(REPLACE|AFTER|BEFORE)\s*$/i;
const SEP = /^={3,}\s*$/;
const CLOSE = /^>{3,}\s*(?:REPLACE|AFTER|BEFORE)?\s*$/i;

const begin = (line) => {
  const hit = OPEN.exec(line);
  return hit && { kind: hit[1].toLowerCase(), anchor: [], text: [] };
};
const done = ({ kind, anchor, text }) => ({
  kind,
  anchor: anchor.join("\n"),
  text: text.join("\n"),
});
const fail = (error) => ({ ok: false, error });

/** @param {{ body: string }} args */
function parseBlocks({ body }) {
  const blocks = [];
  let cur = null;
  let part = "anchor";
  for (const line of String(body).split(/\r?\n/)) {
    if (!cur) {
      cur = begin(line);
      part = "anchor";
    } else if (part === "anchor" && SEP.test(line)) part = "text";
    else if (part === "text" && CLOSE.test(line)) {
      blocks.push(done(cur));
      cur = null;
    } else cur[part].push(line);
  }
  if (cur) return fail(`Block ${blocks.length + 1} is not closed with >>>`);
  if (blocks.length === 0) return fail("No patch block found");
  return { ok: true, blocks };
}

module.exports = { parseBlocks };
