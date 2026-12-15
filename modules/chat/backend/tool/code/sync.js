// sync.js
// Tell the editor that files changed. The editor decides what to reload.

const { broadcast, createLog } = require("./deps");

const CHANGED_CHANNEL = "editor:fs-changed";
const log = createLog({ filename: __filename });

/** @param {{ paths: string[] }} args  absolute paths */
function notifyChanged({ paths }) {
  log.say({ task: "Sync", message: `files=${paths.length}` });
  broadcast({ channel: CHANGED_CHANNEL, payload: { paths } });
}

module.exports = { CHANGED_CHANNEL, notifyChanged };
