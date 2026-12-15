// turn.js
// One chat turn: command layer first (CHAT answers come back from the same call).

const { handleCommand } = require("../tool/module-control");
const code = require("../tool/code");
const { toReply } = require("../../../../shared/obj/command");
const { createLlm } = require("./llm");

/** @param {{ ctx: object, provider: object, apiKey: string }} args */
async function runTurn({ ctx, provider, apiKey }) {
  const llm = createLlm({ ctx, provider, apiKey });
  const handle = code.accepts({ ctx }) ? code.handleCode : handleCommand;
  const outcome = await handle({ ctx, llm });
  return toReply({ outcome, tokenUsed: llm.tokens() });
}

module.exports = { runTurn };
