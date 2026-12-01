// index.js
const { ipcMain } = require("electron");
const { readState, writeState } = require("../../../../src/main/state");
const { registerSessionIpc } = require("../session/ipc");
const { handleSend } = require("../send/handle-send");

function register() {
  registerSessionIpc();
  ipcMain.handle("chat:send", (event, payload) => handleSend(payload));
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
