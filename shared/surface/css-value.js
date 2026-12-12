// css-value.js
// Kiểm tra từng khai báo CSS (property, value) của rule. Chỉ nhận:
//   property trong whitelist (không position/z-index/display → không che nút bấm),
//   var(--x) đã khai báo trong surface, url() CHỈ qua url($asset.<id>).
// Rò dữ liệu / chèn rule bị chặn bởi bộ ký tự an toàn (SAFE) và BANNED.

const PROPS = new Set([
  "background",
  "background-color",
  "background-image",
  "background-size",
  "background-position",
  "background-repeat",
  "opacity",
  "color",
  "border",
  "border-color",
  "border-radius",
  "box-shadow",
  "font-family",
  "font-size",
  "font-weight",
  "filter",
  "backdrop-filter",
]);

const VAR = /var\((--[a-z][a-z0-9-]*)\)/g;
const ASSET = /url\(\$asset\.([A-Za-z0-9_-]+)\)/g;
const SAFE = /^[\w\s.,#%()+\-/]*$/;
const BANNED = /\b(var|url|attr|env|expression|image-set)\s*\(/i;
const SOURCE = /^(https:\/\/|data:image\/)[^"'()\s\\]+$/;
const MAX_VALUE = 200;

// Asset chỉ hợp lệ khi là https hoặc data:image và không chứa ký tự thoát chuỗi.
function assetUrl({ resolveAsset, id }) {
  const source = resolveAsset({ id });
  return typeof source === "string" && SOURCE.test(source) ? source : null;
}

function valueError({ value, declared, resolveAsset }) {
  if (typeof value !== "string" || value.length > MAX_VALUE)
    return `giá trị phải là chuỗi ≤ ${MAX_VALUE} ký tự`;
  const unknown = [...value.matchAll(VAR)]
    .map((m) => m[1])
    .find((name) => !declared.includes(name));
  if (unknown) return `biến "${unknown}" chưa khai báo trong surface`;
  const lost = [...value.matchAll(ASSET)]
    .map((m) => m[1])
    .find((id) => assetUrl({ resolveAsset, id }) === null);
  if (lost) return `asset "${lost}" không có hoặc không an toàn`;
  const rest = value.replace(VAR, "v").replace(ASSET, "a");
  return SAFE.test(rest) && !BANNED.test(rest)
    ? null
    : "giá trị chứa ký tự hoặc hàm không được phép";
}

function declError({ prop, value, declared, resolveAsset }) {
  if (!PROPS.has(prop)) return `property "${prop}" không nằm trong whitelist`;
  const error = valueError({ value, declared, resolveAsset });
  return error ? `${prop}: ${error}` : null;
}

// url($asset.id) → url("<nguồn đã kiểm>"). Chỉ gọi sau khi declError trả null.
const render = ({ value, resolveAsset }) =>
  value.replace(
    ASSET,
    (_match, id) => `url("${assetUrl({ resolveAsset, id })}")`,
  );

module.exports = { declError, render, assetUrl, valueError, PROPS };