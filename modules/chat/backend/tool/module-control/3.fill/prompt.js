// prompt.js
// System prompt of call 2: variables of ONE command as "name: type" pairs, in order.
// The agent replies with ONE JSON array of values (same order, same count).

const { toSchema, plainKeys } = require("../deps");

const typeOf = (spec) => (spec.many ? `${spec.type}[]` : spec.type);
const entityOf = (c, fallback = "") => c.entity ?? fallback;

const optionText = (options) =>
  options.map((o) => `${o.value}=${o.label}`).join(" | ");
const candidateLine = (c) =>
  [`- ${c.id}`, c.label, c.type].filter(Boolean).join(" | ") +
  (c.options ? ` | options: ${optionText(c.options)}` : "");

// Candidates grouped by the variable (entity) they belong to.
function candidateBlocks({ candidates }) {
  const groups = new Map();
  candidates.forEach((c) =>
    groups.set(entityOf(c), [...(groups.get(entityOf(c)) ?? []), c]),
  );
  return [...groups].flatMap(([entity, list]) => [
    `Candidates${entity ? ` for ${entity}` : ""} (use the id exactly):`,
    ...list.map(candidateLine),
  ]);
}

function variableLine({ key, spec, index, candidates }) {
  const optional = spec.optional ? " (optional)" : "";
  const resolved = candidates.some(
    (c) => entityOf(c, spec.entity) === spec.entity,
  );
  const note = !spec.entity
    ? ""
    : resolved
      ? " - one id from the candidates below"
      : ` - ${spec.entity} name as the user typed it`;
  return `${index + 1}. ${key}: ${typeOf(spec)}${optional}${note}`;
}

// Generated variables (e.g. extension code) are NOT in the array.
const generatedLines = ({ specs }) =>
  Object.entries(specs)
    .filter(([, spec]) => spec.generated)
    .map(
      ([key, spec]) =>
        `${key}: put it in a fenced code block after the array - ${spec.generated}`,
    );

/** @param {{ def: object, candidates: object[] }} args */
function systemOf({ def, candidates }) {
  const specs = toSchema(def.args);
  const keys = plainKeys({ schema: def.args });
  const variables = keys.map((key, index) =>
    variableLine({ key, spec: specs[key], index, candidates }),
  );
  // return [
  //   `Fill the variables of command ${def.module}.${def.name}.`,
  //   "Reply with ONE JSON array: one value per variable, same order, same count.",
  //   "Variables (name: type):",
  //   ...variables,
  //   ...candidateBlocks({ candidates }),
  //   `Format: [${keys.map((key) => `<${key}>`).join(", ")}]`,
  //   "Use null for an optional variable you do not know.",
  //   "If a required value is missing from the message, reply ASK:<one short question> instead.",
  // ].join("\n");
  return [
    `Fill the variables of command ${def.module}.${def.name}.`,
    "Reply with ONE JSON array: one value per variable, same order, same count.",
    "Variables (name: type):",
    ...variables,
    ...candidateBlocks({ candidates }),
    `Format: [${keys.map((key) => `<${key}>`).join(", ")}]`,
    ...generatedLines({ specs }),
    ...(def.guide ?? []),
    "Infer every value you can from the message; never ask for something you can choose yourself.",
    "Use null for an optional variable you do not know.",
    "Reply ASK:<one short question> only if a required value truly cannot be inferred.",
  ].join("\n");
}

module.exports = { systemOf };
