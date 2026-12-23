// index.js
const fs = require("fs");
const path = require("path");
const { registerFileIpc } = require("./file/ipc");

const AUTO_COMPLETE_ENTRY = path.join(
  __dirname,
  "tool/auto-complete/backend/index.js",
);
const HINT_ENTRY = path.join(__dirname, "tool/hint/index.js");

function register() {
  registerFileIpc();
  if (fs.existsSync(AUTO_COMPLETE_ENTRY)) {
    require(AUTO_COMPLETE_ENTRY).register();
  }
  if (fs.existsSync(HINT_ENTRY)) {
    require(HINT_ENTRY).register();
  }
}

module.exports = { register };
