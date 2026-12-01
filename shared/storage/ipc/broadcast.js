// broadcast.js
// Phát "storage:changed" tới mọi window, dùng lại shared/ipc/broadcast.
const { broadcast } = require("../../ipc/broadcast");

const CHANGED_CHANNEL = "storage:changed";

/** @param {{ payload: object }} args */
const broadcastChanged = ({ payload }) =>
  broadcast({ channel: CHANGED_CHANNEL, payload });

module.exports = { CHANGED_CHANNEL, broadcastChanged };
