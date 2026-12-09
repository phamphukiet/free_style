// channel.js
// Main side: invoke a command in a worker and wait for its result; push events.

const { MSG } = require("./messages");

const INVOKE_TIMEOUT_MS = 5000;

function createChannel({ timeoutMs = INVOKE_TIMEOUT_MS } = {}) {
  let seq = 0;

  /** @param {{ worker?: Worker, id: string, name: string, args?: object }} args */
  function invoke({ worker, id, name, args }) {
    if (!worker)
      return Promise.reject(new Error(`Extension "${id}" is not running`));
    return new Promise((resolve, reject) => {
      const callId = ++seq;
      const finish = (settle, value) => {
        clearTimeout(timer);
        worker.off("message", onMessage);
        settle(value);
      };
      const onMessage = (msg) => {
        if (msg.type !== MSG.INVOKED || msg.callId !== callId) return;
        if (msg.ok) finish(resolve, msg.data);
        else finish(reject, new Error(msg.error));
      };
      const timer = setTimeout(
        () => finish(reject, new Error(`"${id}.${name}" timed out`)),
        timeoutMs,
      );
      worker.on("message", onMessage);
      worker.postMessage({ type: MSG.INVOKE, callId, name, args });
    });
  }

  const deliver = ({ worker, name, detail }) =>
    worker.postMessage({ type: MSG.EVENT, name, detail });

  return { invoke, deliver };
}

module.exports = { createChannel };
