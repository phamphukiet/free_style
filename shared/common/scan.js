// scan.js
// Quét modules/<id>/backend/setting/<kind>/*.js của các module đang bật (kind: command, surface...).
// Các file của 1 module gộp bằng Object.assign nên mỗi file giữ key riêng. File lỗi bị bỏ qua.

const fs = require("fs");
const path = require("path");
const { createLog } = require("../log");
const { isObject } = require("./types");

function readFile({ log, file }) {
  const defs = log.say({
    task: "Scan",
    message: file,
    run: () => require(file),
    fallback: {},
  });
  return isObject(defs) ? defs : {};
}

function readModule({ log, kind, id, modulesDir }) {
  const dir = path.join(modulesDir, id, "backend", "setting", kind);
  if (!fs.existsSync(dir)) return {};
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".js"))
    .sort()
    .reduce(
      (all, name) =>
        Object.assign(all, readFile({ log, file: path.join(dir, name) })),
      {},
    );
}

/** @param {{ kind: string, activeModules: string[], modulesDir: string }} args
 *  @returns {{ [module: string]: object }} */
function scanModules({ kind, activeModules, modulesDir }) {
  const log = createLog({ filename: __filename, topic: kind });
  const table = {};
  activeModules.forEach((id) => {
    const defs = readModule({ log, kind, id, modulesDir });
    if (Object.keys(defs).length > 0) table[id] = defs;
  });
  return table;
}

module.exports = { scanModules };
