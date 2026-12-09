// compose.js
// Composition root: tạo adapter thật rồi truyền vào usecase.

const path = require("path");
const { registry } = require("../../../shared/storage");
const { broadcast } = require("../../../shared/ipc/broadcast.js");
const activeModules = require("../../active-modules.js");
const { createUsecases } = require("./usecases");
const { createExtensionRepo } = require("./adapters/storage/extension-repo");
const { createCodeStore } = require("./adapters/files/code-store");
const { createCodeWatcher } = require("./adapters/files/code-watcher");
const { getRuntime, listRuntimes } = require("./adapters/runtimes");
const { createWorkerRunner } = require("./adapters/worker/worker-runner");
const { createSettingValues } = require("./adapters/settings/setting-values");
const { createBroadcastChanged } = require("./interface/broadcast");
const { getBus } = require("../../../shared/command");
const {
  getService,
  registerCapability,
} = require("../../../shared/core/capability-registry.js");
const { checkSurfacePack } = require("../../../shared/surface");
const { createSettingSource } = require("./adapters/settings/setting-source");
const { createContrib } = require("./adapters/contrib/contrib");

// owner của settings module (appearance, syntax) không trùng tên module nên khai báo thêm
const RESERVED_OWNERS = ["appearance", "syntax"];

function buildAdapters() {
  const rootDir = path.join(registry.getGlobalDir(), "extensions");
  const commandBus = getBus();
  const settingSource = createSettingSource();
  registerCapability({
    kind: "setting-source",
    id: "extension",
    source: settingSource.source,
  });
  const values = createSettingValues({
    getService,
    openStore: () => registry.open({ namespace: "settings" }),
  });
  const entries = listRuntimes().map(({ entry }) => entry);
  const runner = createWorkerRunner({
    getRuntime,
    commandBus,
    readOwn: values.readOwn,
  });
  const contrib = createContrib({ commandBus, runner });
  registerCapability({ kind: "event-sink", id: "extension", fn: contrib.emit });
  return {
    commandBus,
    contrib,
    runner,
    repo: createExtensionRepo({
      store: registry.open({ namespace: "extensions", scopes: ["global"] }),
    }),
    codeStore: {
      ...createCodeStore({ rootDir }),
      ...createCodeWatcher({ rootDir, entries }),
    },
    runner: createWorkerRunner({
      getRuntime,
      commandBus,
      readOwn: values.readOwn,
    }),
    settings: {
      ...values,
      publish: settingSource.publish,
      retract: settingSource.retract,
    },
  };
}

function compose() {
  const adapters = buildAdapters();
  const usecases = createUsecases({
    ...adapters,
    checkPack: checkSurfacePack,
    broadcast: createBroadcastChanged({ broadcast }),
    reserved: new Set([...activeModules, ...RESERVED_OWNERS]),
  });
  return { adapters, usecases };
}

module.exports = { compose };
