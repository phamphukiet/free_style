// handle-send.js — chọn provider -> chạy -> lưu. Lỗi trả {ok:false}, KHÔNG lưu vào messages.
const sessionStore = require("../session/store");
const {
  getCapability,
} = require("../../../../shared/core/capability-registry");
const { buildContext, resolveKey } = require("./context");
const { runChat } = require("./run");

const fail = (code, message) => ({ ok: false, error: { code, message } });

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
  const provider = getCapability({ kind: "provider", id: ctx.providerId });
  if (!provider) {
    return fail(
      "NO_PROVIDER",
      `Provider "${ctx.providerId || "?"}" chưa chọn hoặc chưa đăng ký.`,
    );
  }
  try {
    const apiKey = resolveKey(ctx.providerId, ctx.keyId);
    if (!apiKey)
      return fail("NO_KEY", `Chưa có API key hợp lệ cho "${ctx.providerId}".`);
    const reply = await runChat({ ctx, provider, apiKey });
    saveTurn(ctx, reply);
    return { ok: true, ...reply };
  } catch (error) {
    return fail(error.code || "SEND_FAILED", error.message);
  }
}

module.exports = { handleSend };
