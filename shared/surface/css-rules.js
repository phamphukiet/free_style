// css-rules.js
// Rule dữ liệu { module, part, state?, css } → CSS text gom theo thẻ host.
// Chạy ở main; renderer chỉ nhận chuỗi CSS đã dựng (xem contrib/sheet.js).

const { isObject, isText, own } = require("../common/types");
const { declError, render } = require("./css-value");

const STATES = { hover: ":hover", active: ":active", focus: ":focus-visible" };

function targetError({ rule, catalog }) {
  const surface = own({ object: catalog, key: rule.module });
  if (!surface) return `module "${rule.module}" không có surface`;
  const part = own({ object: surface.parts, key: rule.part });
  if (!part || !isText(part.host))
    return `part "${rule.module}.${rule.part}" chưa khai báo (cần host)`;
  const badState =
    rule.state !== undefined && !Object.hasOwn(STATES, rule.state);
  return badState ? `state "${rule.state}" không hợp lệ` : null;
}

/** @returns {string|null} null = hợp lệ */
function ruleError({ rule, catalog, resolveAsset }) {
  if (!isObject(rule) || !isObject(rule.css))
    return "rule cần module, part và css (object)";
  const target = targetError({ rule, catalog });
  if (target) return target;
  const declared = Object.keys(catalog[rule.module].vars);
  return (
    Object.entries(rule.css)
      .map(([prop, value]) =>
        declError({ prop, value, declared, resolveAsset }),
      )
      .find(Boolean) ?? null
  );
}

function ruleText({ rule, resolveAsset }) {
  const body = Object.entries(rule.css)
    .map(([prop, value]) => `${prop}:${render({ value, resolveAsset })}`)
    .join(";");
  return `[part~="${rule.part}"]${STATES[rule.state] ?? ""}{${body}}`;
}

/** Rule đã qua ruleError → { [host]: cssText } */
function buildSheets({ rules, catalog, resolveAsset }) {
  const byHost = new Map();
  rules.forEach((rule) => {
    const host = catalog[rule.module].parts[rule.part].host;
    const text = ruleText({ rule, resolveAsset });
    byHost.set(host, [...(byHost.get(host) ?? []), text]);
  });
  return Object.fromEntries(
    [...byHost].map(([host, texts]) => [host, texts.join("\n")]),
  );
}

module.exports = { ruleError, buildSheets };
