// llm.js
// Exposes the "llm" service capability so other modules can run completions
// without importing chat internals directly.

const { readState } = require("../../../../src/main/state");
const {
  getCapability,
  registerCapability,
} = require("../../../../shared/core/capability-registry");
const { buildContext, resolveKey } = require("../send/context");
const { runChat } = require("../send/run");
const { createLog } = require("../../../../shared/log");

const log = createLog({ filename: __filename });

const fail = (code, message) => ({ ok: false, error: { code, message } });

function classifyError(error) {
  const msg = error?.message || "LLM request failed.";
  if (error?.code === "TIMEOUT") return "TIMEOUT";
  if (error?.code === "QUOTA_EXCEEDED") return "QUOTA_EXCEEDED";
  if (/quota|rate.?limit|429|resource.?exhausted/i.test(msg)) {
    return "QUOTA_EXCEEDED";
  }
  return error?.code || "SEND_FAILED";
}

async function complete({ system = "", message }) {
  const selection = readState().chatSelection || {};
  const ctx = buildContext({ ...selection, message });
  const provider = getCapability({ kind: "provider", id: ctx.providerId });
  if (!provider) {
    return fail(
      "NO_PROVIDER",
      `Provider "${ctx.providerId || "none"}" is not selected or registered.`,
    );
  }
  const apiKey = resolveKey(ctx.providerId, ctx.keyId);
  if (!apiKey) {
    return fail("NO_KEY", `No valid API key for "${ctx.providerId}".`);
  }
  try {
    const reply = await runChat({ ctx, provider, apiKey, systemPrompt: system });
    log.say({ task: "Complete", message: `chars=${reply.content.length}` });
    return { ok: true, content: reply.content, tokenUsed: reply.tokenUsed };
  } catch (error) {
    const code = classifyError(error);
    log.say({ task: "Fail", message: `${code}: ${error?.message}` });
    return fail(code, error?.message || "LLM request failed.");
  }
}

function registerLlmService() {
  registerCapability({ kind: "service", id: "llm", api: { complete } });
}

module.exports = { registerLlmService, complete };
