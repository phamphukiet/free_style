// elapsed-timer.js
// Counts seconds while a message is being sent; state lives on host.elapsedSec.

const TICK_MS = 1000;

export function formatElapsed(totalSec) {
  const min = Math.floor(totalSec / 60);
  const sec = String(totalSec % 60).padStart(2, "0");
  return `${min}:${sec}`;
}

export function startTimer(host) {
  const startedAt = Date.now();
  host.elapsedSec = 0;
  clearInterval(host._elapsedTimer);
  host._elapsedTimer = setInterval(() => {
    host.elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
  }, TICK_MS);
}

export function stopTimer(host) {
  clearInterval(host._elapsedTimer);
  host._elapsedTimer = null;
}
