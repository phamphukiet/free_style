// transform.js
// Hàm biến đổi "surface.sheet" (capability setting-transform): rule dữ liệu → { sheets }.
// Validate lại mỗi lần dựng effect: asset bị xóa hay surface đổi thì effect tự biến mất
// (effects.js ghi log lỗi và bỏ effect), không áp sai.

const { ruleError, buildSheets } = require("./css-rules");

/** @param {{ getCatalog: () => object, resolveAsset: Function }} deps */
function createSheetTransform({ getCatalog, resolveAsset }) {
  return function surfaceSheet(raw) {
    const catalog = getCatalog();
    const rules = raw?.rules ?? [];
    const bad = rules
      .map((rule) => ruleError({ rule, catalog, resolveAsset }))
      .find(Boolean);
    if (bad) throw new Error(bad);
    return { sheets: buildSheets({ rules, catalog, resolveAsset }) };
  };
}

module.exports = { createSheetTransform };
