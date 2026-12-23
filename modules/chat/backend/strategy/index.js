// index.js
const { ipcMain } = require("electron");
const { readState, writeState } = require("../../../../src/main/state");
const { registerSessionIpc } = require("../session/ipc");
const { handleSend } = require("../send/handle-send");
const { registerLlmService } = require("../service/llm");
const { createLog } = require("../../../../shared/log");
const log = createLog({ filename: __filename });
const SEND_FALLBACK = {
  ok: false,
  error: { code: "SEND_FAILED", message: "Unexpected error in chat:send" },
};

function register() {
  registerSessionIpc();
  registerLlmService();
  ipcMain.handle("chat:send", (event, payload) =>
    log.say({
      task: "Receive",
      message: `chat:send provider=${payload?.providerId} model=${payload?.model} agent=${payload?.agentId} chars=${payload?.message?.length}`,
      run: () => handleSend(payload),
      fallback: SEND_FALLBACK,
    }),
  );
  ipcMain.handle("chat:save-selection", (_, selection) => {
    writeState({ chatSelection: selection });
    return true;
  });
  ipcMain.handle(
    "chat:load-selection",
    () => readState().chatSelection || null,
  );
}

module.exports = { register };
