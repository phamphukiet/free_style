// converse.js
// Một cuộc hỏi agent: gửi → kiểm tra → hỏi lại tối đa `retries` lần. Không biết gì về lệnh.
// check(raw) trả { ok:true, ... } hoặc { ok:false, message }.

const { ask: defaultAsk } = require("../../../../../shared/command/ask.js");
const { createLog } = require("../../../../../shared/log");
const log = createLog({ filename: __filename, topic: "command" });

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

const retryText = ({ text, message }) =>
  `${text}\n\n(Rejected: ${message}. Follow the reply format exactly.)`;

async function once({ label, system, prompt, route, ask, ms }) {
  const start = Date.now();
  const model = route?.model ?? "default";
  try {
    const raw = await withTimeout(ask({ system, text: prompt, route }), ms);
    log.say({
      task: "Ask",
      message: `${label} model=${model} ${Date.now() - start}ms prompt=${system.length + prompt.length} chars`,
    });
    return { ok: true, raw };
  } catch (error) {
    log.say({
      task: "Ask",
      message: `${label} model=${model} failed after ${Date.now() - start}ms: ${error.message}`,
    });
    return { ok: false, kind: "infra", message: error.message };
  }
}

/** @param {{ label: string, system: string, text: string, check: Function, route?: object, ask?: Function, retries?: number, ms: number }} args */
async function converse({
  label,
  system,
  text,
  check,
  route,
  ask = defaultAsk,
  retries = 1,
  ms = 10000,
}) {
  let prompt = text;
  let message = "";
  for (let attempt = 0; attempt <= retries; attempt++) {
    const asked = await once({ label, system, prompt, route, ask, ms });
    if (!asked.ok) return asked;
    const checked = check(asked.raw);
    if (checked.ok) return checked;
    message = checked.message;
    log.say({ task: "Reject", message: `${label} ${message}` });
    prompt = retryText({ text, message });
  }
  return { ok: false, kind: "invalid", message };
}

module.exports = { converse };
