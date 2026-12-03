// setting-source.js
// Nguồn setting "extension" cho module settings (capability "setting-source", untrusted).
// Ext bật = publish manifest; tắt/xóa = retract → settings dựng lại registry và thu hồi effect.

const { createLog } = require("../../../../../shared/log");
const log = createLog({ filename: __filename });

function createSettingSource() {
  const manifests = new Map(); // extId -> manifest
  const listeners = new Set();
  const notify = () =>
    listeners.forEach((listener) =>
      log.say({
        task: "Notify",
        message: "setting source changed",
        run: listener,
      }),
    );

  return {
    source: {
      id: "extension",
      trusted: false,
      list: () =>
        [...manifests].map(([from, manifest]) => ({ from, manifest })),
      onDidChange: ({ listener }) => {
        listeners.add(listener);
        return { dispose: () => listeners.delete(listener) };
      },
    },
    publish: ({ id, manifest }) => {
      manifests.set(id, manifest);
      notify();
    },
    retract: ({ id }) => manifests.delete(id) && notify(),
  };
}

module.exports = { createSettingSource };
