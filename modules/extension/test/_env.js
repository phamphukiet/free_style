// _env.js
// Hạ tầng test (không phải test): dựng "thế giới thu nhỏ" cho extension, chạy bằng node thuần.
// Dùng ĐỒ THẬT: repo, file code, worker, command bus, setting source.
// Chỉ giả 3 thứ cần Electron/UI:
//   • ~/.vibe                → thư mục tạm
//   • engine của Settings    → settings giả, có hàm choose() = "user chọn trong Settings"
//   • gửi lệnh cho renderer  → ghi vào mảng commandsSent để test kiểm tra

const fs = require("fs");
const os = require("os");
const path = require("path");
const { createRegistry } = require("../../../shared/storage");
const activeModules = require("../../active-modules.js");
const { createUsecases } = require("../backend/usecases");
const {
  createExtensionRepo,
} = require("../backend/adapters/storage/extension-repo");
const { createCodeStore } = require("../backend/adapters/files/code-store");
const { getRuntime } = require("../backend/adapters/runtimes");
const {
  createWorkerRunner,
} = require("../backend/adapters/worker/worker-runner");
const { scanCommands } = require("../backend/adapters/commands/scan-commands");
const {
  createCommandBus,
} = require("../backend/adapters/commands/command-bus");
const {
  createSettingSource,
} = require("../backend/adapters/settings/setting-source");
const {
  createSettingValues,
} = require("../backend/adapters/settings/setting-values");
const presenter = require("../backend/interface/presenter");
const { resolveGlobalDir } = require("../../../shared/storage/location/home");
const MODULES_DIR = path.join(__dirname, "..", "..");
const log = (error) => console.error("  (log)", error.message);
const { createEngine } = require("../../settings/backend/core/engine");
const {
  createRegistry: createSettingsRegistry,
} = require("../../settings/backend/core/registry");
const { shorthands } = require("../../settings/backend/manifest/targets");
const { transforms } = require("../../../shared/surface");
const { createContrib } = require("../backend/adapters/contrib/contrib");

function createFakeSettings({ store }) {
  const pending = new Set();
  return {
    api: {
      get: ({ fallback }) => fallback,
      shorthands,
      idle: () => Promise.all([...pending]),
    },
    track: (promise) => {
      pending.add(promise);
      promise.finally(() => pending.delete(promise));
    },
    // "User chọn trong Settings": ghi vào store, chờ ext chạy lại xong.
    choose: async ({ id, value }) => {
      store.set({ key: id, value, scope: "global" });
      await Promise.all([...pending]);
    },
  };
}

function createWorld({ real = false } = {}) {
  const home = real
    ? resolveGlobalDir() // ~/.vibe thật (hoặc VIBE_HOME)
    : fs.mkdtempSync(path.join(os.tmpdir(), "vibe-ext-test-"));
  const registry = createRegistry({ globalDir: home, followState: false });
   const extStore = registry.open({
     namespace: "extensions",
     scopes: ["global"],
   });
   const settingsStore = registry.open({
     namespace: "settings",
     scopes: ["global"],
   });
  const fake = createFakeSettings({ store: settingsStore });
  const settingSource = createSettingSource();
  const engine = createEngine({
    registry: createSettingsRegistry({
      listSources: () => [settingSource.source],
    }),
    valuesStore: settingsStore,
    presetsStore: registry.open({
      namespace: "settings-presets",
      scopes: ["global"],
    }),
    getTransform: ({ name }) => transforms[name],
  });
  settingSource.source.onDidChange({ listener: () => engine.reload() });
  const commandsSent = [];
  let changes = 0;

  const commandBus = createCommandBus({
    scan: () => scanCommands({ activeModules, modulesDir: MODULES_DIR }),
    send: ({ channel, payload }) =>
      commandsSent.push({ channel, ...payload, at: Date.now() }),
  });
  const values = createSettingValues({
    getService: () => fake.api,
    openStore: () => settingsStore,
  });
  const runner = createWorkerRunner({ getRuntime, commandBus });
  const contrib = createContrib({ commandBus, runner });
  const usecases = createUsecases({
    repo: createExtensionRepo({ store: extStore }),
    codeStore: createCodeStore({ rootDir: path.join(home, "extensions") }),
    runner,
    settings: {
      ...values,
      publish: settingSource.publish,
      retract: settingSource.retract,
    },
    checkPack: () => ({ ok: true }),
    commandBus,
    broadcast: () => {
      changes++;
    },
    reserved: new Set([...activeModules, "appearance", "syntax"]),
    contrib,
  });
  runner.onCrash({
    listener: (crash) => usecases.handleCrash(crash).catch(log),
  });
  values.onChange({
    listener: (event) =>
      fake.track(usecases.onSettingChanged(event).catch(log)),
  });

  return {
    usecases,
    source: settingSource.source,
    settings: fake,
    commandsSent,
    changes: () => changes,
    view: (id) =>
      presenter.extension(usecases.list().find((row) => row.id === id)),
    home,
    settingsStore,
    engine,
    contrib,
    bus: commandBus,
    settled: fake.api.idle,
    flush: () => Promise.all([extStore.flush(), settingsStore.flush()]),
    async cleanup({ keep }) {
      await runner.stopAll();
      registry.closeAll();
      if (real) return; // thư mục thật: KHÔNG BAO GIỜ xoá
      if (keep) return console.log(`\n📁 Thư mục tạm: ${home}`);
      fs.rmSync(home, { recursive: true, force: true });
    },
  };
}

module.exports = { createWorld };
