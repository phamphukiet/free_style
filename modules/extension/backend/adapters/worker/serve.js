// serve.js
// Worker side: runs the commands and event handlers the extension declared.

const { MSG } = require("./messages");
const { plain, handlerOf } = require("./exports");

const messageOf = (error) => error?.message ?? String(error);
const contextOf = (sandbox) => ({
  settings: sandbox.settings,
  commands: sandbox.commands,
});

async function runCommand({ port, exported, sandbox, msg }) {
  const send = (body) =>
    port.postMessage({ type: MSG.INVOKED, callId: msg.callId, ...body });
  const handler = handlerOf({ exported, kind: "commands", name: msg.name });
  if (!handler)
    return send({ ok: false, error: `Command "${msg.name}" is not defined` });
  try {
    const data = await sandbox.call(() =>
      handler(msg.args ?? {}, contextOf(sandbox)),
    );
    return send({ ok: true, data: plain(data) ?? null });
  } catch (error) {
    return send({ ok: false, error: messageOf(error) });
  }
}

async function runEvent({ port, exported, sandbox, msg }) {
  const handler = handlerOf({ exported, kind: "events", name: msg.name });
  if (!handler) return;
  try {
    await sandbox.call(() => handler(msg.detail ?? null, contextOf(sandbox)));
  } catch (error) {
    port.postMessage({ type: MSG.ERROR, message: messageOf(error) });
  }
}

const HANDLERS = { [MSG.INVOKE]: runCommand, [MSG.EVENT]: runEvent };

function serveCalls({ port, exported, sandbox }) {
  port.on("message", (msg) =>
    HANDLERS[msg.type]?.({ port, exported, sandbox, msg }),
  );
}

module.exports = { serveCalls };
