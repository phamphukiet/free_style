// prompt.js
// System prompt of the fallback turn. Exists only when no built-in module fits.
// Action meaning comes from each command's label, not from this file.

const { exampleLines } = require("../1.route/prompt");

/** @param {{ commands: object[], names: string[], notice?: string }} args */
function systemOf({ commands, names, notice }) {
  const module = commands[0].module;
  return [
    `No built-in module can do this. Use module "${module}". Reply ONE JSON line only:`,
    `["${module}","action","target"]`,
    "Actions:",
    ...commands.map((def) => `${def.name}: ${def.label}`),
    `Existing items: ${names.join(", ") || "none"}`,
    "target is the name of an existing item for every action except create.",
    "For create, target is a short title you choose.",
    "Examples:",
    ...exampleLines({ commands }),
    notice,
  ]
    .filter(Boolean)
    .join("\n");
}

module.exports = { systemOf };