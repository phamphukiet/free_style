// args.js
// Kiểm tra tham số lệnh theo ArgSpec { type, many?, optional?, entity? }.
// Vẫn nhận dạng cũ { tênArg: "string" } để lệnh hiện có không phải sửa.

const toSpec = (spec) => (typeof spec === "string" ? { type: spec } : spec);
const typeText = (spec) => (spec.many ? `${spec.type}[]` : spec.type);
const BOOL = new Map(
  Object.entries({
    true: true,
    on: true,
    yes: true,
    1: true,
    false: false,
    off: false,
    no: false,
    0: false,
  }),
);
const toBool = (v) => BOOL.get(String(v).trim().toLowerCase()) ?? v;
const CAST = { string: String, number: Number, boolean: toBool };
const onEmptyOf = (spec) => spec.onEmpty ?? "create"; // "create" | "list"
const castValue = ({ spec, value }) => {
  const cast = CAST[spec.type] ?? ((v) => v);
  return spec.many ? [].concat(value).map((v) => cast(v)) : cast(value);
};
const isPair = (p) =>
  Array.isArray(p) && p.length === 2 && typeof p[0] === "string";
const isPairs = (v) => Array.isArray(v) && v.length > 0 && v.every(isPair);

/** Tên tham số thường (không phải generated), theo thứ tự khai báo. */
const plainKeys = ({ schema = {} }) =>
  Object.entries(toSchema(schema))
    .filter(([, spec]) => !spec.generated)
    .map(([key]) => key);

/** Mảng value theo vị trí → args. Lệnh chỉ có 1 tham số many thì cả mảng là giá trị của nó. */
function fromValues({ schema, values }) {
  const specs = toSchema(schema);
  const keys = plainKeys({ schema });
  const single = keys.length === 1 && specs[keys[0]].many;
  const picked = single ? [values] : values;
  return Object.fromEntries(
    keys
      .map((key, i) => [key, picked[i]])
      .filter(([, value]) => value != null)
      .map(([key, value]) => [key, castValue({ spec: specs[key], value })]),
  );
}

function noteOf(spec) {
  if (spec.generated)
    return `in a fenced code block, not in the array: ${spec.generated}`;
  if (spec.entity)
    return `${spec.entity} name exactly as the user typed it, not an id`;
  return "";
}

function describeArg([key, spec]) {
  const note = noteOf(spec);
  const head = `${key}${spec.optional ? "?" : ""}: ${typeText(spec)}`;
  return note ? `${head} - ${note}` : head;
}

// ["target: string - setting name exactly as ...", "value: string"]
/** @param {{ schema?: object }} args */
const describeArgs = ({ schema = {} }) =>
  Object.entries(toSchema(schema)).map(describeArg);

// Tham số do LLM sinh nguyên khối (VD code ext): lấy từ khối ```, không nằm trong mảng JSON.
/** @param {{ schema?: object }} args */
const generatedKeys = ({ schema = {} }) =>
  Object.entries(toSchema(schema))
    .filter(([, spec]) => spec.generated)
    .map(([key]) => key);
    
const toSchema = (args = {}) =>
  Object.fromEntries(Object.entries(args).map(([k, s]) => [k, toSpec(s)]));

function valueError({ spec, value }) {
  if (spec.type === "pairs")
    return isPairs(value) ? null : "phải là mảng cặp [key, value]";
  if (!spec.many) {
    return typeof value === spec.type ? null : `phải là ${spec.type}`;
  }
  const ok =
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((v) => typeof v === spec.type);
  return ok ? null : `phải là mảng ${spec.type} không rỗng`;
}

function argsError({ schema = {}, args }) {
  if (args === null || typeof args !== "object") return "args phải là object";
  const specs = toSchema(schema);
  const extra = Object.keys(args).find((key) => !Object.hasOwn(specs, key));
  if (extra) return `không có tham số "${extra}"`;
  for (const [key, spec] of Object.entries(specs)) {
    if (args[key] === undefined && spec.optional) continue;
    const error = valueError({ spec, value: args[key] });
    if (error) return `tham số "${key}" ${error}`;
  }
  return null;
}

module.exports = { toSchema, argsError, describeArgs, generatedKeys, fromValues, plainKeys, onEmptyOf };
