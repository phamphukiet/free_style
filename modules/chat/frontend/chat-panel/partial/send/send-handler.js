// send-handler.js
import { handleNewSession } from "../session/session-handler.js";
import { createLog } from "@shared/log/log_renderer.js";
import { startTimer, stopTimer } from "./elapsed-timer.js";
import { registry } from "@modules/registry.js";

const log = createLog({ module: "chat", file: "send-handler.js" });
function toast(message) {
  window.dispatchEvent(
    new CustomEvent("workbench:toast", { detail: { message } }),
  );
}

function callSend(host, message, sessionId, answer) {
  registry.getConfigConsumers().forEach((save) => save());
  const [providerId, keyId] = host.selectedKeyRef.split(":");
  return window.api.chat.send({
    message,
    module: host.tabId,
    sessionId,
    answer: answer?.id ?? null,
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
    { role: "assistant", content: reply.content, ask: reply.ask },
  ];
  host.tokenUsed += reply.tokenUsed || 0;
}

function onFail({ host, sessionId, content, message, answer }) {
  toast(message);
  if (host.sessionId !== sessionId) return;
  host.messages = host.messages.slice(0, -1);
  if (!answer) host.inputValue ||= content;
}

export async function handleSend(host, answer = null) {
  const content = answer ? answer.label : host.inputValue.trim();
  log.say({
    task: "Click",
    message: `chars=${content.length} sending=${host.sending} session=${host.sessionId || "none"} answer=${answer?.id ?? "none"}`,
  });
  if (!content || host.sending) return;
  if (!host.sessionId) await handleNewSession(host);

  const sessionId = host.sessionId;
  host.messages = [...host.messages, { role: "user", content }];
  if (!answer) host.inputValue = "";
  host.sending = true;
  startTimer(host);
  await host.updateComplete;
  host._scrollToBottom();

  try {
    const reply = await callSend(host, content, sessionId, answer);
    log.say({
      task: "Reply",
      message: `ok=${Boolean(reply?.ok)} code=${reply?.error?.code ?? "none"}`,
    });
    if (reply?.ok) {
      onSuccess(host, sessionId, reply);
    } else {
      const message = reply?.error?.message || "Gửi thất bại.";
      onFail({ host, sessionId, content, message, answer });
    }
  } catch (error) {
    log.fail({ message: error.message });
    onFail({ host, sessionId, content, message: error.message, answer });
  } finally {
    stopTimer(host);
    host.sending = false;
    await host.updateComplete;
    host._scrollToBottom();
  }
}
