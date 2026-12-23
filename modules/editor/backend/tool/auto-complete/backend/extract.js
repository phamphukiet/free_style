// extract.js
// Extracts the first closed fenced code block from an LLM reply.

const BAD_REPLY = {
  ok: false,
  error: {
    code: "BAD_REPLY",
    message: "AI response did not contain a valid closed code block.",
  },
};

function extractCode({ text }) {
  if (typeof text !== "string" || !text.trim()) return BAD_REPLY;
  const openMatch = text.match(/```[^\r\n]*\r?\n/);
  if (!openMatch) return BAD_REPLY;
  const contentStart = openMatch.index + openMatch[0].length;
  const rest = text.slice(contentStart);
  const closeMatch = rest.match(/\r?\n```(?:\s|$)|^```(?:\s|$)/);
  if (!closeMatch) return BAD_REPLY;
  const code = rest.slice(0, closeMatch.index);
  return { ok: true, code };
}

module.exports = { extractCode };
