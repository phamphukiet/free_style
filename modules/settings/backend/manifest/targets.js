// targets.js
// Target effect mà EXTENSION được dùng = các target do module đang bật khai báo
// (modules/<id>/backend/setting/target/*.js). Module built-in (trusted) không bị giới hạn.
//   via   : transform BẮT BUỘC (nơi duy nhất kiểm dữ liệu, không có payload thô nào xuống renderer)
//   sets  : true = ext được viết tắt `sets: "--biến"` cho target này
//   pack  : { key, field } = ext được viết tắt pack[key] → payload[field]
// Thêm target: 1 file khai báo ở module sở hữu handler + 1 handler ở frontend.

const path = require("path");
const activeModules = require("../../../active-modules.js");
const { scanModules } = require("../../../../shared/common/scan");
const { isObject, isText } = require("../../../../shared/common/types");

const MODULES_DIR = path.join(__dirname, "..", "..", "..");

const validPack = (pack) =>
  pack === undefined ||
  (isObject(pack) && isText(pack.key) && isText(pack.field));
const isValid = (def) =>
  isObject(def) && (def.via === undefined || isText(def.via)) && validPack(def.pack);

// Map (không phải object) để tên như "__proto__" không chạm prototype.
function build({ scan }) {
  const table = new Map();
  Object.values(scan()).forEach((defs) =>
    Object.entries(defs)
      .filter(([target, def]) => isValid(def) && !table.has(target)) // module đứng trước thắng
      .forEach(([target, def]) => table.set(target, def)),
  );
  return table;
}

/** @param {{ scan: () => { [module: string]: object } }} deps */
function createTargets({ scan }) {
  let table = null;
  const all = () => (table ??= build({ scan }));
  const rows = () => [...all()].map(([target, def]) => ({ target, ...def }));

  return {
    list: () => [...all().keys()],
    isAllowed: ({ target }) => all().has(target),
    requiredVia: ({ target }) => all().get(target)?.via ?? null,
    // Cho ext biên dịch cú pháp viết tắt: { sets: {target,via}|null, packs: [{target,via,key,field}] }
    shorthands: () => {
      const hit = rows().find((row) => row.sets === true);
      return {
        sets: hit ? { target: hit.target, via: hit.via ?? null } : null,
        packs: rows()
          .filter((row) => row.pack)
          .map(({ target, via, pack }) => ({
            target,
            via: via ?? null,
            key: pack.key,
            field: pack.field,
          })),
      };
    },
    invalidate: () => {
      table = null;
    },
  };
}

const targets = createTargets({
  scan: () =>
    scanModules({ kind: "target", activeModules, modulesDir: MODULES_DIR }),
});

module.exports = {
  createTargets,
  isAllowedTarget: targets.isAllowed,
  requiredVia: targets.requiredVia,
  shorthands: targets.shorthands,
};