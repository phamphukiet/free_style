// pick.js
// The agent only proposes a name; the app checks it against the bus.
// Unknown name -> one retry with a notice, then NONE.

const { createLog, routeNone } = require("../deps");
const { findCommand } = require("../4.guard/lookup");
const { route } = require("./route");

const log = createLog({ filename: __filename });

/** @param {{ ctx: object, llm: object, commands: object[] }} args */
async function pickRoute({ ctx, llm, commands }) {
  const exists = (r) =>
    r.kind !== "cmd" ||
    findCommand({ commands, module: r.module, feature: r.feature });
  const first = await route({ ctx, llm, commands });
  if (exists(first)) return first;
  log.say({
    task: "Retry",
    message: `unknown ${first.module}.${first.feature}`,
  });
  const notice = `"${first.module}.${first.feature}" does not exist. Pick from the list.`;
  const second = await route({ ctx, llm, commands, notice });
  return exists(second) ? second : routeNone();
}

module.exports = { pickRoute };
