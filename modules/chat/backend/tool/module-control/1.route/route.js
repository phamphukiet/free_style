// route.js
// Call 1: ask the agent which command (if any) fits the message.

const { createLog, describeRoute } = require("../deps");
const { systemOf } = require("./prompt");
const { parseReply } = require("./parse");

const log = createLog({ filename: __filename });

/** @param {{ ctx: object, llm: object, commands: object[], notice?: string }} args */
async function route({ ctx, llm, commands, notice = "" }) {
  const system = systemOf({ commands, tabModule: ctx.module, notice });
  const result = parseReply(await llm.ask({ system, message: ctx.message }));
  log.say({ task: "Route", message: describeRoute(result) });
  return result;
}

module.exports = { route };
