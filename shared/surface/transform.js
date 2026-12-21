// transform.js
// Transform (capability "setting-transform") cho 3 target của surface. Validate lại MỖI LẦN dựng effect:
// asset bị xóa hay surface đổi thì transform ném lỗi → effects.js phát effect revoked (xem settings).
//   surface.sheet : { rules } → { sheets }       target css.sheet
//   surface.vars  : { "--x": giá trị } → { "--x": chuỗi CSS an toàn }   target css.vars
//   surface.slot  : { slots } → { slots }        target ext.slot

const { ruleError, buildSheets } = require("./css-rules");
const { assetUrl, valueError, render } = require("./css-value");
const { checkPack, VAR_NAME } = require("./guard");
const { isObject, own } = require("../common/types");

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

const allVars = (catalog) =>
  Object.assign({}, ...Object.values(catalog).map((surface) => surface.vars));

function numberText({ name, spec, value }) {
  const ok =
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= (spec.min ?? -Infinity) &&
    value <= (spec.max ?? Infinity);
  if (!ok) throw new Error(`${name}: số ngoài khoảng cho phép`);
  return String(value);
}

function assetText({ name, value, resolveAsset }) {
  const source = assetUrl({ resolveAsset, id: value });
  if (!source)
    throw new Error(`${name}: asset "${value}" không có hoặc không an toàn`);
  return `url("${source}")`;
}

const VAR_TEXT = { asset: assetText, number: numberText, string: plainText };

function varText({ name, spec, value, resolveAsset }) {
  const make = own({ object: VAR_TEXT, key: spec.type });
  if (!make) throw new Error(`${name}: kiểu "${spec.type}" chưa hỗ trợ`);
  return make({ name, spec, value, resolveAsset });
}

function plainText({ name, value, resolveAsset }) {
  const error = valueError({ value, declared: [], resolveAsset });
  if (error) throw new Error(`${name}: ${error}`);
  return render({ value, resolveAsset });
}

function createVarsTransform({ getCatalog, resolveAsset }) {
  return function surfaceVars(raw) {
    const vars = allVars(getCatalog());
    return Object.fromEntries(
      Object.entries(isObject(raw) ? raw : {})
        .filter(([, value]) => value !== "")
        .map(([name, value]) => {
          const spec = own({ object: vars, key: name });
          if (spec) return [name, varText({ name, spec, value, resolveAsset })];
          if (!VAR_NAME.test(name))
            throw new Error(`biến "${name}" không hợp lệ`);
          return [name, plainText({ name, value, resolveAsset })];
        }),
    );
  };
}

function createSlotTransform({ getCatalog, resolveAsset }) {
  return function surfaceSlot(raw) {
    const slots = raw?.slots ?? [];
    const verdict = checkPack({
      pack: { slots },
      catalog: getCatalog(),
      resolveAsset,
    });
    if (!verdict.ok) throw new Error(verdict.error);
    return { slots };
  };
}

module.exports = {
  createSheetTransform,
  createVarsTransform,
  createSlotTransform,
};
