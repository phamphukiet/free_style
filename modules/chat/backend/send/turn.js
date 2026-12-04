// turn.js
// One chat turn: command layer first (CHAT answers come back from the same call).

const { handleCommand } = require("../tool/module-control");
const { toReply } = require("../../../../shared/obj/command");
const { createLlm } = require("./llm");

/** @param {{ ctx: object, provider: object, apiKey: string }} args */
async function runTurn({ ctx, provider, apiKey }) {
  const llm = createLlm({ ctx, provider, apiKey });
  const outcome = await handleCommand({ ctx, llm });
  return toReply({ outcome, tokenUsed: llm.tokens() });
}

module.exports = { runTurn };
