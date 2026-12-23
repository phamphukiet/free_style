// index.js
const { registerAutoCompleteIpc } = require("./ipc");

function register() {
  registerAutoCompleteIpc();
}

module.exports = { register };
