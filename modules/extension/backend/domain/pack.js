// pack.js
// Biên dịch 2 cú pháp viết tắt của ext thành effects chuẩn của settings. Thuần JS, không biết tên target:
// target/via/field đến từ `shorthands` (settings công bố từ modules/*/backend/setting/target/).
//   mức 0: setting { sets: "--bg-image" } → effect { payload: { "--bg-image": "$value" } }
//   mức 1: pack { styles, slots }         → 1 setting bật/tắt, option mang dữ liệu pack

const { isObject } = require("../../../../shared/common/types");

const PACK_KEY = "pack";
const ON = "on";
const OFF = "off";
const MAX_DATA_BYTES = 8 * 1024; // khớp MAX_DATA_BYTES của settings/manifest/spec.js

const routeOf = ({ target, via }) => ({ target, ...(via ? { via } : {}) });

function setsEffects({ sets, shorthands }) {
  if (sets === undefined) return [];
  if (typeof sets !== "string" || !sets.startsWith("--"))
    throw new Error('"sets" phải là tên biến CSS, VD "--bg-image"');
  if (!shorthands.sets)
    throw new Error('chưa có target cho "sets" (chưa module nào mở biến CSS)');
  return [{ ...routeOf(shorthands.sets), payload: { [sets]: "$value" } }];
}

function usedPacks({ pack, shorthands }) {
  const known = shorthands.packs.map((item) => item.key);
  const bad = Object.keys(pack).find(
    (key) => key !== "label" && !known.includes(key),
  );
  if (bad) throw new Error(`pack."${bad}" chưa có hook hỗ trợ`);
  return shorthands.packs.filter((item) => pack[item.key] !== undefined);
}

/** Pack → 1 setting select on/off; null nếu ext không khai báo pack. */
function packDefinition({ extId, group, pack, shorthands, order }) {
  if (pack === undefined) return null;
  if (!isObject(pack)) throw new Error("pack phải là object");
  const used = usedPacks({ pack, shorthands });
  if (used.length === 0) return null;
  const data = (on) =>
    Object.fromEntries(used.map(({ key }) => [key, on ? pack[key] : []]));
  if (JSON.stringify(data(true)).length > MAX_DATA_BYTES)
    throw new Error(`pack quá lớn (tối đa ${MAX_DATA_BYTES / 1024}KB)`);
  return {
    id: `${extId}.${PACK_KEY}`,
    group,
    label: pack.label ?? "Áp dụng giao diện",
    type: "select",
    default: ON,
    scope: "global",
    control: "dropdown",
    order,
    options: [
      { value: ON, label: "Bật", data: data(true) },
      { value: OFF, label: "Tắt", data: data(false) },
    ],
    effects: used.map(({ key, field, ...route }) => ({
      ...routeOf(route),
      payload: { [field]: `$option.data.${key}` },
    })),
  };
}

module.exports = { PACK_KEY, setsEffects, packDefinition };
