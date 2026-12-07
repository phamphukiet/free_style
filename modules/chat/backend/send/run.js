// run.js — runs one turn: calls provider.chatCompletion with a timeout.
const { createLog } = require("../../../../shared/log");
const { withTimeout } = require("./timeout");
const {
  chatRequest,
  chatReply,
  describeRequest,
} = require("../../../../shared/obj/chat");
const { limiterFor } = require("./limiter");

const log = createLog({ filename: __filename });
const REQUEST_TIMEOUT_MS = 90_000;

const toContent = (raw) =>
  typeof raw === "string" ? raw : (raw?.content ?? JSON.stringify(raw));

/** @param {{ ctx: object, provider: object, apiKey: string }} args */
async function runChat({ ctx, provider, apiKey, systemPrompt = "" }) {
  const startedAt = Date.now();
  const request = chatRequest({
    apiKey,
    message: ctx.message,
    model: ctx.model,
    systemPrompt,
  });
  log.say({
    task: "Request",
    message: JSON.stringify(describeRequest(request)),
  });
  const limiter = limiterFor({
    key: `${ctx.providerId}:${ctx.keyId || "default"}`,
  });
  const raw = await limiter.run({
    task: () =>
      withTimeout({
        promise: provider.client.chatCompletion(request),
        ms: REQUEST_TIMEOUT_MS,
        label: `${ctx.providerId} request`,
      }),
  });
  log.say({ task: "Response", message: `ms=${Date.now() - startedAt}` });
  return chatReply({
    content: toContent(raw),
    tokenUsed: raw?.usage?.totalTokens ?? 0,
  });
}

module.exports = { runChat };
