// send-handler.js
import { handleNewSession } from "../session/session-handler.js";
import { createLog } from "@shared/log/log_renderer.js";
import { startTimer, stopTimer } from "./elapsed-timer.js";

const log = createLog({ module: "chat", file: "send-handler.js" });
function toast(message) {
  window.dispatchEvent(
    new CustomEvent("workbench:toast", { detail: { message } }),
  );
}

function callSend(host, message, sessionId) {
  const [providerId, keyId] = host.selectedKeyRef.split(":");
  return window.api.chat.send({
    message,
    sessionId,
    agentId: host.selectedAgentId || null,
    providerId: providerId || null,
    keyId: keyId || null,
    model: host.selectedModel || null,
  });
}

function onSuccess(host, sessionId, reply) {
  if (host.sessionId !== sessionId) return; // đã đổi session, không nhét nhầm
  host.messages = [
    ...host.messages,
    { role: "assistant", content: reply.content },
  ];
  host.tokenUsed += reply.tokenUsed || 0;
}

function onFail(host, sessionId, content, message) {
  toast(message);
  if (host.sessionId !== sessionId) return;
  host.messages = host.messages.slice(0, -1); // gỡ tin chưa được lưu
  host.inputValue ||= content; // trả lại nội dung để gửi lại
}

export async function handleSend(host) {
  const content = host.inputValue.trim();
  log.say({
    task: "Click",
    message: `chars=${content.length} sending=${host.sending} session=${host.sessionId || "none"}`,
  });
  if (!content || host.sending) return;
  if (!host.sessionId) await handleNewSession(host);

  const sessionId = host.sessionId;
  host.messages = [...host.messages, { role: "user", content }];
  host.inputValue = "";
  host.sending = true;
  startTimer(host);
  await host.updateComplete;
  host._scrollToBottom();

  try {
    const reply = await callSend(host, content, sessionId);
    log.say({
      task: "Reply",
      message: `ok=${Boolean(reply?.ok)} code=${reply?.error?.code ?? "none"}`,
    });
    if (reply?.ok) onSuccess(host, sessionId, reply);
    else
      onFail(
        host,
        sessionId,
        content,
        reply?.error?.message || "Gửi thất bại.",
      );
  } catch (error) {
    log.fail({ message: error.message });
    onFail(host, sessionId, content, error.message);
  } finally {
    stopTimer(host);
    host.sending = false;
    await host.updateComplete;
    host._scrollToBottom();
  }
}
