// prompt.js
// System prompt of the otherwise turn. Action meaning comes from each command's label.

/** @param {{ commands: object[], def: object, reason: string, notice?: string }} args */
function systemOf({ commands, def, reason, notice }) {
  return [
    `"${def.module}.${def.name}" could not run: ${reason}.`,
    `Pick another action of module "${def.module}" that can do the user's request. Reply ONE JSON line only:`,
    `["${def.module}","action"]`,
    "or NONE if no action below can do it.",
    "Actions:",
    ...commands.map((c) => `${c.name}: ${c.label}`),
    notice,
  ]
    .filter(Boolean)
    .join("\n");
}

module.exports = { systemOf };
