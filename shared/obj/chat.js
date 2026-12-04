// chat.js
// Single source of truth for chat object shapes. To change a signature, add the
// field here with a default; existing callers keep working and consumers read
// only the fields they need.

/** @typedef {{ role: "user"|"assistant"|"system", content: string }} ChatTurn */
/** @typedef {{ apiKey: string, message: string, model?: string, systemPrompt?: string,
 *   history?: ChatTurn[], tools?: object[], options?: object }} ChatRequest */
/** @typedef {{ content: string, tokenUsed?: number, stopReason?: string,
 *   ask?: { options: { id: string, label: string }[] } | null }} ChatReply */
/** @typedef {{ apiKey: string }} ModelsRequest */

// Roles stay provider-neutral here; each client maps them (Gemini uses "model", not "assistant").
const chatRequest = ({
  apiKey,
  message,
  model = "",
  systemPrompt = "",
  history = [],
  tools = [],
  options = {},
}) => ({ apiKey, message, model, systemPrompt, history, tools, options });

const modelsRequest = ({ apiKey }) => ({ apiKey });

const chatReply = ({
  content,
  tokenUsed = 0,
  stopReason = "",
  ask = null,
}) => ({
  content,
  tokenUsed,
  stopReason,
  ask,
});

const chatFailure = ({ code = "SEND_FAILED", message }) => ({
  ok: false,
  error: { code, message },
});

// Safe for logs: never includes apiKey or message text.
const describeRequest = (request) => ({
  model: request.model || "default",
  chars: request.message.length,
  history: request.history.length,
  tools: request.tools.length,
  hasSystemPrompt: request.systemPrompt !== "",
});

module.exports = {
  chatRequest,
  modelsRequest,
  chatReply,
  chatFailure,
  describeRequest,
};
