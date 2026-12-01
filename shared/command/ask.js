// shared/command/ask.js
const { createLog } = require("../log");
const log = createLog({ filename: __filename, topic: "command" });

const NO_AGENTS = Object.freeze({ get: () => null });

function keyOf({ providerId, keyId }) {
  const {
    loadCredentialsSync,
    decrypt,
  } = require("../../src/main/ipc/credentials/storage");
  const entries = loadCredentialsSync()[providerId]?.keys || [];
  const entry = keyId ? entries.find((k) => k.id === keyId) : entries[0];
  return entry ? decrypt(entry) : null;
}

const usable = (route) => Boolean(route?.providerId && route?.model);

function managerRoute() {
  const { getService } = require("../core/capability-registry.js");
  return getService({ id: "agents", needs: ["get"], fallback: NO_AGENTS }).get({
    id: "manager",
  });
}

function prepare(route) {
  const { getCapability } = require("../core/capability-registry.js");
  const picked = usable(route) ? route : managerRoute();
  const provider =
    picked && getCapability({ kind: "provider", id: picked.providerId });
  const apiKey = provider && keyOf(picked);
  if (!apiKey) throw new Error("chưa có provider/key cho router");
  return { picked, provider, apiKey };
}

/** Hỏi tự do, trả chữ. Dùng cho nhịp cần sinh code. */
async function ask({ system, text, route }) {
  const { picked, provider, apiKey } = prepare(route);
  const reply = await provider.client.chatCompletion(
    apiKey,
    text,
    picked.model,
    system,
  );
  return typeof reply === "object" ? reply.content : reply;
}

/**
 * Hỏi qua đường chatWithTools (đường chat đang chạy ổn), ép trả lời bằng đúng 1 tool.
 * Trả về args của tool; không gọi tool thì ném lỗi.
 * @param {{ system: string, text: string, route?: object, tool: { name: string, description: string, parameters: object } }} args
 */
async function askTool({ system, text, route, tool }) {
  const { picked, provider, apiKey } = prepare(route);
  if (!provider.client.chatWithTools)
    throw new Error(`${picked.providerId} không hỗ trợ tool`);
  const start = Date.now();
  let captured = null;
  log.say({
    task: "Send",
    message: `${picked.providerId}/${picked.model} tool=${tool.name} system=${system.length} chars`,
  });
  await provider.client.chatWithTools(apiKey, text, picked.model, {
    systemPrompt: system,
    toolSpecs: [tool],
    executeToolCall: async (name, args = {}) => {
      if (name === tool.name) captured = args;
      return { ok: true };
    },
  });
  log.say({
    task: "Reply",
    message: `${Date.now() - start}ms called=${Boolean(captured)}`,
  });
  if (!captured) throw new Error("agent không gọi tool");
  return captured;
}

module.exports = { ask, askTool, keyOf };
