// llm.js
// Adapter the command layer uses: ask({ system, message }) -> text, tokens() -> total spent.

const { runChat } = require("./run");

/** @param {{ ctx: object, provider: object, apiKey: string }} args */
function createLlm({ ctx, provider, apiKey }) {
  let tokens = 0;
  return {
    ask: async ({ system, message }) => {
      const reply = await runChat({
        ctx: { ...ctx, message },
        provider,
        apiKey,
        systemPrompt: system,
      });
      tokens += reply.tokenUsed;
      return reply.content;
    },
    tokens: () => tokens,
  };
}

module.exports = { createLlm };