// run.js — chạy 1 lượt: gọi provider.chatCompletion.
const { chatRequest } = require("../../../../shared/obj/chat");

const toContent = (raw) =>
  typeof raw === "string" ? raw : (raw?.content ?? JSON.stringify(raw));

/** @param {{ ctx: object, provider: object, apiKey: string }} args */
async function runChat({ ctx, provider, apiKey }) {
  const raw = await provider.client.chatCompletion(
    chatRequest({ apiKey, message: ctx.message, model: ctx.model }),
  );
  return { content: toContent(raw), tokenUsed: raw?.usage?.totalTokens ?? 0 };
}

module.exports = { runChat };
