// close-hook.js
// Holds the window close ONCE so running extensions can react to "app closing"
// (e.g. save files). Holds only when an extension subscribed; otherwise no delay.

const { createLog } = require("../../../../../shared/log");
const { CLOSING } = require("../../domain/app-events");
const log = createLog({ filename: __filename });

const GRACE_MS = 800;
const DEVTOOLS = "devtools://";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isMain = (win) => !win.webContents.getURL().startsWith(DEVTOOLS);

/** @param {{ app: object, contrib: object, readOwn: Function, wait?: Function }} deps */
function createCloseHook({ app, contrib, readOwn, wait = sleep }) {
  let notified = false;
  let quitting = false;

  const graceMs = () => readOwn({ key: "closeGraceMs", fallback: GRACE_MS });

  // Quit path: window close was held, so repeat app.quit(). Plain close: close the window.
  function proceed({ win }) {
    if (quitting) return app.quit();
    if (!win.isDestroyed()) win.close();
  }

  function hold({ event, win }) {
    notified = true;
    event.preventDefault();
    log.say({ task: "Closing", message: "notify extensions" });
    contrib.emit({ ...CLOSING, detail: null });
    return wait(graceMs())
      .catch(() => {})
      .finally(() => proceed({ win }));
  }

  function onClose({ event, win }) {
    if (notified || !isMain(win) || !contrib.wants(CLOSING)) return;
    hold({ event, win });
  }

  function onCreated(win) {
    notified = false; // a new window starts a new session
    win.on("close", (event) => onClose({ event, win }));
  }

  return {
    attach() {
      app.on("before-quit", () => {
        quitting = true;
      });
      app.on("browser-window-created", (_event, win) => onCreated(win));
    },
  };
}

module.exports = { createCloseHook };
