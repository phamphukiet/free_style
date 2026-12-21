// index.js
// Nạp toàn bộ provider con trong modules/api/. Thêm provider mới (VD "claude"):
// thêm 1 dòng require ở đây — KHÔNG đụng ipc.js, KHÔNG đụng provider-factory.js.
const fs = require("fs");
const path = require("path");
const { ipcMain } = require("electron");
const {
  registerCapability,
} = require("../../../shared/core/capability-registry.js");
const { listKeys } = require("../../../src/main/ipc/credentials/keys");
const { exposeApi } = require("./tool/module-control");
const { CHANNEL } = require("./const.js");
const { detectProvider } = require("./provider-detector.js");
const {
  listCustomProviders,
  saveCustomProvider,
  registerAllCustomProviders,
} = require("./custom-provider-store.js");

function register() {
  const keyDir = path.resolve(__dirname, "../key");

  for (const name of fs.readdirSync(keyDir)) {
    const backend = path.join(keyDir, name, "backend", "index.js");

    if (!fs.existsSync(backend)) continue;

    try {
      const module = require(backend);
      if (typeof module.register === "function") {
        module.register();
      }
    } catch (e) {
      console.error(`[api/backend] Provider "${name}" register() LỖI:`, e);
    }
  }

  registerAllCustomProviders();

  ipcMain.handle(CHANNEL.detectKey, async (event, payload) => {
    const { value, baseUrl } =
      typeof payload === "string" ? { value: payload } : payload || {};
    return detectProvider({ apiKey: value, baseUrl });
  });

  ipcMain.handle(CHANNEL.listCustomProviders, () => listCustomProviders());

  ipcMain.handle(CHANNEL.saveCustomProvider, (event, provider) =>
    saveCustomProvider(provider),
  );

  registerCapability({
    id: "keys",
    kind: "service",
    api: { list: listKeys },
  });
  exposeApi();
}

module.exports = { register };
