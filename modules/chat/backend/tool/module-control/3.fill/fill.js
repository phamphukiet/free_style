// fill.js
// Call 2: ask the agent for the values of ONE command.

const { createLog, describeFill } = require("../deps");
const { systemOf } = require("./prompt");
const { parseFill } = require("./parse");

const log = createLog({ filename: __filename });

/** @param {{ def: object, message: string, candidates: object[], llm: object }} args */
async function fill({ def, message, candidates, llm }) {
  const system = systemOf({ def, candidates });
  const raw = await llm.ask({ system, message });
  log.say({ task: "Prompt", message: system });
  log.say({ task: "Raw", message: String(raw) });
  const result = parseFill({ def, text: String(raw ?? "").trim() });
  log.say({
    task: "Fill",
    message: `${def.module}.${def.name} ${describeFill(result)}`,
  });
  return result;
}

module.exports = { fill };
