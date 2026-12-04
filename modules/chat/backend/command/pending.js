// pending.js
// RAM, one step per session: a turn that stopped to ask the user.
// Step types: clarify | choice | confirm | create. Expires so stale buttons do nothing.

const TTL_MS = 5 * 60_000;
const keyOf = (sessionId) => sessionId || "none";

/** @param {{ ttlMs?: number, now?: () => number }} args */
function createPending({ ttlMs = TTL_MS, now = Date.now } = {}) {
  const steps = new Map();
  return {
    put: ({ sessionId, step }) => {
      steps.set(keyOf(sessionId), { step, at: now() });
    },
    // Always consumed: a new message without an answer drops the old question.
    take: ({ sessionId }) => {
      const entry = steps.get(keyOf(sessionId));
      steps.delete(keyOf(sessionId));
      return entry && now() - entry.at <= ttlMs ? entry.step : null;
    },
  };
}

module.exports = { createPending, pending: createPending() };
