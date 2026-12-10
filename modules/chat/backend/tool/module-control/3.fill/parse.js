// parse.js
// Agent text -> Fill. Values are a positional JSON array; generated args
// (e.g. extension code) come from fenced blocks, not from the array.

const { generatedKeys, fromValues, fillArgs, fillAsk } = require("../deps");

const FENCE = /```([\w-]*)\n([\s\S]*?)```/g;

const fencesOf = (text) =>
  [...text.matchAll(FENCE)].map((m) => ({
    lang: m[1].toLowerCase(),
    body: m[2],
  }));

function tryArray(source) {
  const hit = /\[[\s\S]*\]/.exec(source);
  try {
    const values = hit ? JSON.parse(hit[0]) : null;
    return Array.isArray(values) ? values : null;
  } catch {
    return null;
  }
}

const ASK = /^\s*ASK:\s*([\s\S]+)$/i;
const UNREADABLE =
  "I could not read the values for that command. Please rephrase.";

function parseValues(text) {
  const json = fencesOf(text)
    .filter((f) => f.lang === "json")
    .map((f) => f.body);
  return [text.replace(FENCE, ""), ...json].map(tryArray).find(Boolean) ?? null;
}

/** @param {{ def: object, text: string }} args */
function parseFill({ def, text }) {
  const asked = ASK.exec(text);
  if (asked) return fillAsk({ question: asked[1].trim() });
  const values = parseValues(text);
  if (!values) return fillAsk({ question: UNREADABLE });
  const args = fromValues({ schema: def.args, values });
  const codes = fencesOf(text)
    .filter((f) => f.lang !== "json")
    .map((f) => f.body.replace(/\n$/, ""));
  generatedKeys({ schema: def.args }).forEach((key, i) => {
    if (codes[i] !== undefined) args[key] = codes[i];
  });
  return fillArgs({ args });
}

module.exports = { parseFill };
