// scan.js
// Quét modules/<id>/backend/setting/command/*.js. Logic quét nằm ở common/scan.js.
const { createScanner } = require("../common/scan");

const scanCommands = createScanner({ kind: "command", topic: "command" });

module.exports = { scanCommands };