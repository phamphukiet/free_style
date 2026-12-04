// handle-send.js — chọn provider -> chạy -> lưu. Lỗi trả {ok:false}, KHÔNG lưu vào messages.
const sessionStore = require("../session/store");
const {
  getCapability,
} = require("../../../../shared/core/capability-registry");
const { buildContext, resolveKey } = require("./context");
const { createLog } = require("../../../../shared/log");
const log = createLog({ filename: __filename });
const { chatFailure } = require("../../../../shared/obj/chat");
const fail = (code, message) => chatFailure({ code, message });
const { runTurn } = require("./turn");

function saveTurn(ctx, reply) {
  if (!ctx.sessionId) return;
  const id = ctx.sessionId;
  sessionStore.appendMessage(id, { role: "user", content: ctx.message });
  sessionStore.appendMessage(
    id,
    { role: "assistant", content: reply.content },
    reply.tokenUsed,
  );
}

async function handleSend(payload) {
  const ctx = buildContext(payload);
  log.say({
    task: "Context",
    message: `provider=${ctx.providerId} key=${ctx.keyId} model=${ctx.model} agent=${ctx.agentId}`,
  });
  const provider = getCapability({ kind: "provider", id: ctx.providerId });
  log.say({
    task: "Provider",
    message: `${ctx.providerId} registered=${Boolean(provider)}`,
  });
  if (!provider) {
    return fail(
      "NO_PROVIDER",
      `Provider "${ctx.providerId || "?"}" chưa chọn hoặc chưa đăng ký.`,
    );
  }
  try {
    const apiKey = resolveKey(ctx.providerId, ctx.keyId);
    log.say({ task: "Key", message: `resolved=${Boolean(apiKey)}` });
    if (!apiKey)
      return fail("NO_KEY", `Chưa có API key hợp lệ cho "${ctx.providerId}".`);
    const reply = await runTurn({ ctx, provider, apiKey });
    saveTurn(ctx, reply);
    log.say({
      task: "Reply",
      message: `chars=${reply.content.length} tokens=${reply.tokenUsed}`,
    });
    return { ok: true, ...reply };
  } catch (error) {
    log.say({
      task: "Fail",
      message: `${error.code || "SEND_FAILED"}: ${error.message}`,
    });
    return fail(error.code || "SEND_FAILED", error.message);
  }
}

module.exports = { handleSend };
