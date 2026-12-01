// scan.js
// Quét modules/<id>/backend/setting/<kind>/*.js của các module đang bật (dùng cho command, surface).
// Mỗi file export 1 object; các file của 1 module gộp bằng Object.assign nên mỗi file giữ key riêng.
// File lỗi bị bỏ qua, không làm sập quét.

const fs = require("fs");
const path = require("path");
const { createLog } = require("../log");
const { isObject } = require("./types");

/** @param {{ kind: string, topic?: string }} args */
function createScanner({ kind, topic = kind }) {
  const log = createLog({ filename: __filename, topic });

  const readFile = ({ file }) => {
    const defs = log.say({
      task: "Scan",
      message: file,
      run: () => require(file),
      fallback: {},
    });
    return isObject(defs) ? defs : {};
  };

  function readModule({ id, modulesDir }) {
    const dir = path.join(modulesDir, id, "backend", "setting", kind);
    if (!fs.existsSync(dir)) return {};
    return fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".js"))
      .sort()
      .reduce(
        (all, name) =>
          Object.assign(all, readFile({ file: path.join(dir, name) })),
        {},
      );
  }

  /** @returns {{ [module: string]: object }} */
  return function scan({ activeModules, modulesDir }) {
    const table = {};
    activeModules.forEach((id) => {
      const defs = readModule({ id, modulesDir });
      if (Object.keys(defs).length > 0) table[id] = defs;
    });
    return table;
  };
}

module.exports = { createScanner };
