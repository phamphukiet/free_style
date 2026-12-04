// limiter.js
// Sliding-window rate limit per API key (free keys: 4 calls per minute).
// Calls over the limit wait in a FIFO queue instead of failing with 429.

const { createLog } = require("../../../../shared/log");
const log = createLog({ filename: __filename });

const MAX_CALLS = 4;
const WINDOW_MS = 60_000;
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {{ max?: number, windowMs?: number, now?: () => number, sleep?: (ms: number) => Promise<void> }} args */
function createLimiter({
  max = MAX_CALLS,
  windowMs = WINDOW_MS,
  now = Date.now,
  sleep = defaultSleep,
} = {}) {
  const stamps = [];
  let queue = Promise.resolve();

  const purge = () => {
    while (stamps.length > 0 && stamps[0] <= now() - windowMs) stamps.shift();
  };

  async function acquire() {
    purge();
    while (stamps.length >= max) {
      const waitMs = stamps[0] + windowMs - now();
      log.say({ task: "Wait", message: `rate limit, waiting ${waitMs}ms` });
      await sleep(waitMs);
      purge();
    }
    stamps.push(now());
  }

  /** @param {{ task: () => Promise<any> }} args */
  function run({ task }) {
    const slot = queue.then(acquire);
    queue = slot.catch(() => {});
    return slot.then(task);
  }

  return { run };
}

const limiters = new Map(); // "providerId:keyId" -> limiter (ids only, never the key)

function limiterFor({ key }) {
  if (!limiters.has(key)) limiters.set(key, createLimiter());
  return limiters.get(key);
}

module.exports = { createLimiter, limiterFor };