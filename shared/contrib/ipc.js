// ipc.js
// surface catalog, renderer events -> event sinks, slot buttons -> command bus.

const { ipcMain } = require("electron");
const { getBus } = require("../command");
const { getCatalog } = require("../surface");
const { listCapabilities } = require("../core/capability-registry.js");

function registerContribIpc() {
  ipcMain.handle("surface:catalog", () => getCatalog().all());
  ipcMain.handle("contrib:emit", (_event, payload) => {
    listCapabilities({ kind: "event-sink" }).forEach(({ fn }) => fn(payload));
    return true;
  });
  ipcMain.handle("contrib:run", (_event, payload) => getBus().run(payload));
}

module.exports = { registerContribIpc };
