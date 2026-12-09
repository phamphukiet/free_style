const activeModules = require("../../modules/active-modules.js");
const { registerModulesIpc } = require("./ipc/modules-flags.js");
const { registerWindowIpc } = require("./ipc/window.js");
const { registerFsIpc } = require("./ipc/fs.js");
const { registerSystemIpc } = require("./ipc/open_link.js");
const { registerCredentialsIpc } = require("./ipc/credentials/index.js");
const { registerStorageIpc } = require("../../shared/storage/ipc/index.js");
const { registerContribIpc } = require("../../shared/contrib/ipc.js");
const { registerAssetsIpc } = require("../../shared/assets/ipc.js");

function registerWindowIpcWrapper() {
  registerWindowIpc();
  registerFsIpc();
  registerSystemIpc();
  registerCredentialsIpc();
  registerModulesIpc();
  registerStorageIpc();
  registerContribIpc();
  registerAssetsIpc();

  for (const id of activeModules) {
    try {
      const mod = require(`../../modules/${id}/backend/index.js`);
      if (typeof mod.register !== "function") {
        console.warn(`[main/ipc] Module "${id}" không export "register"`);
      } else {
        mod.register();
        // console.log(`[main/ipc] Module "${id}" backend register() OK`);
      }
    } catch (e) {
      console.error(`Failed to load "${id}" backend`, e);
    }
  }
}

module.exports = { registerWindowIpc: registerWindowIpcWrapper };
