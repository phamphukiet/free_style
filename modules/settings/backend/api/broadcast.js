// broadcast.js
// Engine đổi → báo mọi window: "settings:changed" ({id,value}, tương thích code cũ)
// và "settings:effects" (batch effect đã resolve cho shared/setting/effect.js).

const { BrowserWindow } = require("electron");
const { createLog } = require("../../../../shared/log");
const log = createLog({ filename: __filename });

function send({ channel, payload }) {
  BrowserWindow.getAllWindows().forEach((win) => {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  });
}

function bindBroadcast({ engine }) {
  const offChange = engine.onDidChange({
    listener: ({ ids }) => {
      log.say({ task: "Broadcast", message: ids.join(", ") });
      ids.forEach((id) => {
        const value = engine.inspect({ id }).value;
        send({ channel: "settings:changed", payload: { id, value } });
      });
      const effects = ids.flatMap((id) => engine.effectsFor({ id }));
      if (effects.length > 0)
        send({ channel: "settings:effects", payload: effects });
    },
  });
  const offRevoke = engine.onDidRevoke({
    listener: ({ effects }) =>
      send({ channel: "settings:effects", payload: effects }),
  });
  return {
    dispose: () => {
      offChange.dispose();
      offRevoke.dispose();
    },
  };
}

module.exports = { bindBroadcast };
