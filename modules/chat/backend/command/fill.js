// fill.js
// P2: ONE call that fills the args of ONE command. Reply = JSON array (positional)
// or ASK:<question>. Generated args (e.g. extension code) come from fenced blocks.

const {
  describeArgs,
  generatedKeys,
  plainKeys,
  fromValues,
} = require("../../../../shared/command/args");
const { createLog } = require("../../../../shared/log");
const {
  fillArgs,
  fillAsk,
  describeFill,
} = require("../../../../shared/obj/command");

const log = createLog({ filename: __filename, topic: "command" });
const FENCE = /```[\w-]*\n([\s\S]*?)```/g;
const ASK = /^\s*ASK:\s*([\s\S]+)$/i;
const UNREADABLE =
  "I could not read the values for that command. Please rephrase.";

const optionText = (options) =>
  options.map((o) => `${o.value}=${o.label}`).join(" | ");
const withOptions = (c) =>
  c.options ? ` | options: ${optionText(c.options)}` : "";
const candidateLine = (c) =>
  `- ${c.id} | ${c.label} | ${c.type}${withOptions(c)}`;

function systemOf({ def, candidates }) {
  const keys = plainKeys({ schema: def.args });
  const found =
    candidates.length > 0
      ? ["Candidates (use the id exactly):", ...candidates.map(candidateLine)]
      : [];
  return [
    `Fill the arguments of command ${def.module}.${def.name} (${def.label}).`,
    `Reply with ONE JSON array of values in this order: [${keys.join(", ")}].`,
    "Use null for an optional value you do not know.",
    "Convert units to the unit shown in the candidate label or options.",
    "If a required value is missing from the message, reply ASK:<one short question> instead.",
    "Arguments:",
    ...describeArgs({ schema: def.args }).map((line) => `- ${line}`),
    ...found,
    ...[].concat(def.guide ?? []),
  ].join("\n");
}

function parseValues(text) {
  const hit = /\[[\s\S]*\]/.exec(text.replace(FENCE, ""));
  try {
    const values = hit ? JSON.parse(hit[0]) : null;
    return Array.isArray(values) ? values : null;
  } catch {
    return null;
  }
}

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

/** @param {{ def: object, message: string, candidates: object[], llm: object }} args */
async function fill({ def, message, candidates, llm }) {
  const raw = await llm.ask({ system: systemOf({ def, candidates }), message });
  const result = parseFill({ def, text: String(raw ?? "").trim() });
  log.say({
    task: "Fill",
    message: `${def.module}.${def.name} ${describeFill(result)}`,
  });
  return result;
}

module.exports = { fill, parseFill };
