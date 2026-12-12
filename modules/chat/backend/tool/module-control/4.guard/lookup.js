// lookup.js
// Find things in the command list. Pure functions, no I/O.

const { toSchema } = require("../deps");

const visible = (commands) =>
  commands.filter((def) => !def.creator && !def.fallback);
const creatorOf = (commands) => commands.find((def) => def.creator) ?? null;

const findCommand = ({ commands, module, action }) =>
  commands.find((def) => def.module === module && def.name === action) ?? null;

// Variables that point at an entity, in schema order: [{ key, entity }].
const entitiesOf = ({ def }) =>
  Object.entries(toSchema(def.args))
    .filter(([, spec]) => spec.entity)
    .map(([key, spec]) => ({ key, entity: spec.entity }));

module.exports = { visible, creatorOf, findCommand, entitiesOf };
