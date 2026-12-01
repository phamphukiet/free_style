// index.js
const { registerFileIpc } = require("./file/ipc");

function register() {
  registerFileIpc();
}

module.exports = { register };
