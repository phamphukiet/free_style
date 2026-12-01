// types.js
// Kiểm tra kiểu dùng chung (trước đây lặp ở settings/validate, manifest/guard, args...).

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isText = (value) => typeof value === "string" && value.trim() !== "";

// Đọc key sở hữu của object, chặn "__proto__", "constructor" khi key đến từ dữ liệu ngoài.
const own = ({ object, key }) =>
  typeof key === "string" && Object.hasOwn(object ?? {}, key)
    ? object[key]
    : undefined;

module.exports = { isObject, isText, own };
