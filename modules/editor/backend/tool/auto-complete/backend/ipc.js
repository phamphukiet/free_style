// ipc.js
const { ipcMain } = require("electron");
const { runAutoComplete } = require("./run");
const { createLog } = require("../../../../../../shared/log");

const log = createLog({ filename: __filename });
const FALLBACK = {
  ok: false,
  error: { code: "SEND_FAILED", message: "Unexpected error in auto-complete:run" },
};

function registerAutoCompleteIpc() {
  ipcMain.handle("auto-complete:run", (_, payload) =>
    log.say({
      task: "Receive",
      message: `mode=${payload?.mode} kind=${payload?.kind} lang=${payload?.language}`,
      run: () => runAutoComplete(payload),
      fallback: FALLBACK,
    }),
  );
}

module.exports = { registerAutoCompleteIpc };
