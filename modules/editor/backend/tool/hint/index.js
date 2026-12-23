// index.js
// Entry point for the editor hint backend tool.

const { registerHintIpc } = require("./ipc");

function register() {
  registerHintIpc();
}

module.exports = { register };
