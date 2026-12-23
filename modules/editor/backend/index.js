// index.js
const fs = require("fs");
const path = require("path");
const { registerFileIpc } = require("./file/ipc");

const AUTO_COMPLETE_ENTRY = path.join(
  __dirname,
  "tool/auto-complete/backend/index.js",
);

function register() {
  registerFileIpc();
  if (fs.existsSync(AUTO_COMPLETE_ENTRY)) {
    require(AUTO_COMPLETE_ENTRY).register();
  }
}

module.exports = { register };
