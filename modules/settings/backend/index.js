// index.js
// Điểm vào duy nhất của backend settings: dựng engine, nối IPC/service/tool/mention.
// Không chứa logic nghiệp vụ.

const path = require("path");
const { app } = require("electron");
const { registry: storage } = require("../../../shared/storage");
const {
  registerCapability,
  getCapability,
  listCapabilities,
} = require("../../../shared/core/capability-registry.js");
const activeModules = require("../../active-modules.js");
const { createRegistry } = require("./core/registry");
const { createEngine } = require("./core/engine");
const { migrateLegacy } = require("./core/migrate-legacy");
const { createSources } = require("./sources");
const { createConnectors } = require("./connectors");
const { createCommands } = require("./api/commands");
const { registerSettingsIpc } = require("./api/ipc");
const { bindBroadcast } = require("./api/broadcast");
const { createSettingsService } = require("./api/service");
const { transforms: surfaceTransforms } = require("../../../../shared/surface");

const TRANSFORMS = {
  "theme.vars": themeVars,
  "theme.monacoBase": themeMonacoBase,
  "syntax.monaco": syntaxMonaco,
  "syntax.terminal": syntaxTerminal,
  ...surfaceTransforms,
};

function buildEngine() {
  const listSources = createSources({
    activeModules,
    modulesDir: path.join(__dirname, "..", ".."),
  });
  return createEngine({
    registry: createRegistry({ listSources }),
    valuesStore: storage.open({ namespace: "settings" }),
    presetsStore: storage.open({
      namespace: "settings-presets",
      scopes: ["global"],
    }),
    getTransform: ({ name }) =>
      getCapability({ kind: "setting-transform", id: name })?.fn,
  });
}

function followSources({ engine }) {
  listCapabilities({ kind: "setting-source" }).forEach(({ source }) =>
    source.onDidChange?.({ listener: () => engine.reload() }),
  );
}

function register() {
  const engine = buildEngine();
  followSources({ engine });
  require("./setting").register();
  migrateLegacy({
    file: path.join(app.getPath("userData"), "settings-store.json"),
    set: engine.set,
    addPreset: engine.addPreset,
  });
  const linkStore = storage.open({
    namespace: "settings-links",
    scopes: ["global"],
  });
  const connectors = createConnectors({ engine, store: linkStore });

  registerSettingsIpc({ commands: createCommands({ engine, connectors }) });
  bindBroadcast({ engine });
  registerCapability({
    id: "settings",
    kind: "service",
    api: createSettingsService({ engine }),
  });
}

module.exports = { register };
