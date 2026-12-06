// coerce.js
// Chat sends every value as a string. Convert it to the type a definition expects.
// Throws a short reason; the owner's own validation still checks ranges afterwards.

const TRUE = new Set(["true", "on", "yes", "1"]);
const FALSE = new Set(["false", "off", "no", "0"]);

const lower = (value) => String(value).trim().toLowerCase();

function toBoolean({ value }) {
  if (TRUE.has(lower(value))) return true;
  if (FALSE.has(lower(value))) return false;
  throw new Error("expected true or false");
}

function toNumber({ value }) {
  const text = String(value).trim();
  const number = Number(text);
  if (text === "" || !Number.isFinite(number))
    throw new Error("expected a number");
  return number;
}

// Options keep their original type (30, not "30"): match by value, then by label.
function toOption({ options, value }) {
  const wanted = lower(value);
  const same = (field) => (o) => String(o[field]).toLowerCase() === wanted;
  const hit = options.find(same("value")) ?? options.find(same("label"));
  if (!hit) {
    throw new Error(`not one of: ${options.map((o) => o.value).join(", ")}`);
  }
  return hit.value;
}

const CAST = { boolean: toBoolean, number: toNumber, select: toOption };

/** @param {{ type: string, options?: { value: any, label: string }[], value: any }} args */
function coerce({ type, options = [], value }) {
  const cast = CAST[type];
  return cast ? cast({ options, value }) : String(value);
}

module.exports = { coerce };
