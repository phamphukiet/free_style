// index.js
// Điểm vào backend extension: nối các lớp, đăng ký capability + IPC, khởi động nền.
// Chưa nối vào app: chỉ chạy khi "extension" được bỏ comment trong modules/active-modules.js.

const { app } = require("electron");
const { compose } = require("./compose");
const { registerExtensionIpc } = require("./interface/ipc");
const presenter = require("./interface/presenter");
const { createLog } = require("../../../shared/log");
const log = createLog({ filename: __filename });
const { exposeExtension } = require("./tool/module-control");
const { createCloseHook } = require("./adapters/app/close-hook");

// Chạy sau khi mọi module register() xong, lúc đó service "settings" mới sẵn sàng.
async function boot({ adapters, usecases }) {
  adapters.runner.onCrash({
    listener: (crash) =>
      log.say({
        task: "Crash",
        message: `${crash.id}: ${crash.message}`,
        run: () => usecases.handleCrash(crash),
      }),
  });
  adapters.settings.onChange({
    listener: (event) =>
      log.say({
        task: "SettingChanged",
        message: event.ids.join(", "),
        run: () => usecases.onSettingChanged(event),
      }),
  });
  adapters.codeStore.watch({
    listener: (event) => usecases.onCodeChanged(event),
  });
  await usecases.sync();
}

function register() {
  const { adapters, usecases } = compose();
  registerExtensionIpc({ usecases, presenter });
  exposeExtension({ usecases });
  app.on("will-quit", () => adapters.runner.stopAll());
  createCloseHook({
    app,
    contrib: adapters.contrib,
    readOwn: adapters.settings.readOwn,
  }).attach();
  setImmediate(() =>
    log.say({ task: "Boot", run: () => boot({ adapters, usecases }) }),
  );
}

module.exports = { register };
