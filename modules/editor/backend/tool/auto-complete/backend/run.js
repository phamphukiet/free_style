// run.js
// Coordinates prompt building, calling the "llm" service, and extracting code.

const { getService } = require("../../../../../../shared/core/capability-registry");
const { buildPrompt } = require("./prompt");
const { extractCode } = require("./extract");

const NO_LLM = {
  ok: false,
  error: { code: "NO_PROVIDER", message: "LLM service is unavailable." },
};

async function runAutoComplete(payload) {
  if (!payload?.targetCode) {
    return {
      ok: false,
      error: { code: "BAD_REQUEST", message: "Target code is empty." },
    };
  }
  const llm = getService({ id: "llm", needs: ["complete"] });
  if (!llm) return NO_LLM;
  const { system, message } = buildPrompt(payload);
  const reply = await llm.complete({ system, message });
  if (!reply?.ok) return reply;
  return extractCode({ text: reply.content });
}

module.exports = { runAutoComplete };
