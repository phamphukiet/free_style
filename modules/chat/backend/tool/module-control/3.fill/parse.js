// parse.js
// Agent text -> Fill. Values are a positional JSON array; generated args
// (e.g. extension code) come from fenced blocks, not from the array.

const { generatedKeys, fromValues, fillArgs, fillAsk } = require("../deps");

const FENCE = /```[\w-]*\n([\s\S]*?)```/g;
const ASK = /^\s*ASK:\s*([\s\S]+)$/i;
const UNREADABLE =
  "I could not read the values for that command. Please rephrase.";

function parseValues(text) {
  const hit = /\[[\s\S]*\]/.exec(text.replace(FENCE, ""));
  try {
    const values = hit ? JSON.parse(hit[0]) : null;
    return Array.isArray(values) ? values : null;
  } catch {
    return null;
  }
}

/** @param {{ def: object, text: string }} args */
function parseFill({ def, text }) {
  const asked = ASK.exec(text);
  if (asked) return fillAsk({ question: asked[1].trim() });
  const values = parseValues(text);
  if (!values) return fillAsk({ question: UNREADABLE });
  const args = fromValues({ schema: def.args, values });
  const codes = [...text.matchAll(FENCE)].map((m) => m[1].replace(/\n$/, ""));
  generatedKeys({ schema: def.args }).forEach((key, i) => {
    if (codes[i] !== undefined) args[key] = codes[i];
  });
  return fillArgs({ args });
}

module.exports = { parseFill };
