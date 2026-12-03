// timeout.js
// Rejects if the promise does not settle in time, so the UI never waits forever.

/** @param {{ promise: Promise<any>, ms: number, label: string }} args */
function withTimeout({ promise, ms, label }) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error(`${label} timed out after ${ms / 1000}s`);
      error.code = "TIMEOUT";
      reject(error);
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { withTimeout };