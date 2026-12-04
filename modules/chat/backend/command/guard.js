// guard.js
// App-side checks (0 calls): command lookup, args validation, entity and option checks.

const { argsError, toSchema } = require("../../../../shared/command/args");

const visible = (commands) => commands.filter((def) => !def.creator);
const creatorOf = (commands) => commands.find((def) => def.creator) ?? null;

const findCommand = ({ commands, module, feature }) =>
  commands.find((def) => def.module === module && def.name === feature) ?? null;

const entityKeyOf = ({ def }) =>
  Object.entries(toSchema(def.args)).find(([, spec]) => spec.entity)?.[0] ??
  null;

/** @returns {string|null} reason, or null when args are acceptable */
function check({ def, args, candidates }) {
  const bad = argsError({ schema: def.args, args });
  if (bad) return bad;
  const key = entityKeyOf({ def });
  const skip = key === null || args[key] === undefined;
  if (skip || candidates.some((c) => c.id === args[key])) return null;
  return `unknown ${toSchema(def.args)[key].entity} "${args[key]}"`;
}

// The value must be one of the resolved entity's options (compared as text:
// the command layer casts to the declared arg type, e.g. 30 -> "30").
function choiceOf({ def, args, candidates }) {
  const key = entityKeyOf({ def });
  const entity = candidates.find((c) => c.id === args[key]);
  const options = entity?.options ?? [];
  const accepted = options.some((o) => String(o.value) === String(args.value));
  return options.length === 0 || accepted
    ? null
    : { key: "value", entity, options };
}

module.exports = {
  visible,
  creatorOf,
  findCommand,
  entityKeyOf,
  check,
  choiceOf,
};
