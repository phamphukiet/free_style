// chat.js

/** @typedef {{ apiKey: string, message: string, model?: string, systemPrompt?: string }} ChatRequest */
/** @typedef {{ apiKey: string }} ModelsRequest */

const chatRequest = ({ apiKey, message, model = "", systemPrompt = "" }) => ({
  apiKey,
  message,
  model,
  systemPrompt,
});

const modelsRequest = ({ apiKey }) => ({ apiKey });

module.exports = { chatRequest, modelsRequest };
