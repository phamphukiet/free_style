// coerce.js
// Chat sends every value as a string. Convert it to the type the definition
// expects. Throws a short reason; engine.set still validates ranges afterwards.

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
function toOption({ def, value }) {
  const wanted = lower(value);
  const same = (field) => (o) => String(o[field]).toLowerCase() === wanted;
  const hit =
    def.options.find(same("value")) ?? def.options.find(same("label"));
  if (!hit) {
    throw new Error(
      `not one of: ${def.options.map((o) => o.value).join(", ")}`,
    );
  }
  return hit.value;
}

const CAST = { boolean: toBoolean, number: toNumber, select: toOption };

/** @param {{ def: object, value: any }} args */
function coerce({ def, value }) {
  const cast = CAST[def.type];
  return cast ? cast({ def, value }) : String(value);
}

module.exports = { coerce };
