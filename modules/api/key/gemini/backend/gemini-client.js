// gemini-client.js
// Trách nhiệm duy nhất: gọi Gemini generateContent (không tool) + listModels.
// Chat CÓ tool nằm ở gemini-tools.js, không lặp code gọi API ở đây.

const { generateContentUrl, listModelsUrl } = require("./const.js");
const { toQuotaError } = require("../../../backend/quota.js");
const { createLog } = require("../../../../../shared/log");
const log = createLog({ filename: __filename, topic: "chat" });

const RETRY_STATUS = new Set([500, 503, 504]);
const RETRY_DELAYS_MS = [1000, 3000, 7000];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGemini(apiKey, model, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(generateContentUrl(model, apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();

    const err = await res.json().catch(() => ({}));
    if (res.status === 429) throw toQuotaError(err);

    const delay = RETRY_DELAYS_MS[attempt];
    if (RETRY_STATUS.has(res.status) && delay !== undefined) {
      log.say({
        task: "Retry",
        message: `status=${res.status} model=${model} attempt=${attempt + 1} wait=${delay}ms`,
      });
      await sleep(delay);
      continue;
    }
    const error = new Error(
      err?.error?.message || `Gemini API error (${res.status})`,
    );
    error.code = err?.error?.status || "SEND_FAILED"; // e.g. UNAVAILABLE
    error.status = res.status;
    throw error;
  }
}

function extractText(data) {
  const parts = data.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || "").join("") || "(không có phản hồi)";
}

async function chatCompletion({ apiKey, message, model, systemPrompt = "" }) {
  const body = { contents: [{ role: "user", parts: [{ text: message }] }] };
  if (systemPrompt)
    body.systemInstruction = { parts: [{ text: systemPrompt }] };
  const data = await callGemini(apiKey, model, body);
  return extractText(data);
}

async function listModels({ apiKey }) {
  const res = await fetch(listModelsUrl(apiKey));
  if (!res.ok) return [];
  const data = await res.json();
  return (data.models || [])
    .filter((m) =>
      (m.supportedGenerationMethods || []).includes("generateContent"),
    )
    .map((m) => ({ id: m.name.replace("models/", ""), name: m.displayName }));
}

module.exports = { callGemini, extractText, chatCompletion, listModels };
