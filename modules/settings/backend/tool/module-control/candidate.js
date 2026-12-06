// candidate.js
// Setting definition -> Candidate the chat puts in the fill prompt.

const { candidate } = require("../../../../../shared/obj/command");

function typeText(def) {
  const bounded = def.min !== undefined || def.max !== undefined;
  if (def.type !== "number" || !bounded) return def.type;
  return `number (${def.min ?? ""}-${def.max ?? ""})`;
}

const optionsOf = (def) =>
  def.type === "select"
    ? def.options.map(({ value, label }) => ({ value, label }))
    : null;

/** @param {{ def: object }} args */
const toCandidate = ({ def }) =>
  candidate({
    id: def.id,
    label: def.label,
    type: typeText(def),
    options: optionsOf(def),
  });

module.exports = { toCandidate };
