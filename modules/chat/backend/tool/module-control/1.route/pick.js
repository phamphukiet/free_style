// pick.js
// The agent only proposes a name; the app checks it against the pool.
// Unknown name -> one retry with a notice, then NONE.

const { createLog, routeNone } = require("../deps");
const { findCommand } = require("../4.guard/lookup");
const { route } = require("./route");

const log = createLog({ filename: __filename });

/** @param {{ ctx: object, llm: object, commands: object[], build?: Function }} args */
async function pickRoute({ ctx, llm, commands, build }) {
  const exists = (r) =>
    r.kind !== "cmd" ||
    findCommand({ commands, module: r.module, action: r.action });
  const first = await route({ ctx, llm, commands, build });
  if (exists(first)) return first;
  log.say({
    task: "Retry",
    message: `unknown ${first.module}.${first.action}`,
  });
  const notice = `"${first.module}.${first.action}" does not exist. Pick from the list.`;
  const second = await route({ ctx, llm, commands, notice, build });
  return exists(second) ? second : routeNone();
}

module.exports = { pickRoute };
