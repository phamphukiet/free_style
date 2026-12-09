// exports.js
// Reads what an extension exported: command metadata, event names, handlers.

const { isObject } = require("../../../../../shared/common/types");

const tableOf = (exported, kind) =>
  isObject(exported[kind]) ? exported[kind] : {};

function plain(value) {
  const text = JSON.stringify(value);
  return text === undefined ? undefined : JSON.parse(text);
}

const commandMeta = (exported) =>
  plain(
    Object.fromEntries(
      Object.entries(tableOf(exported, "commands")).map(([name, c]) => [
        name,
        {
          label: c?.label,
          aliases: c?.aliases,
          danger: c?.danger,
          args: c?.args,
        },
      ]),
    ),
  );

const eventNames = (exported) => Object.keys(tableOf(exported, "events"));

// commands: { run(args, ctx) }   events: function(detail, ctx)
function handlerOf({ exported, kind, name }) {
  const table = tableOf(exported, kind);
  if (!Object.hasOwn(table, name)) return null;
  const fn = kind === "commands" ? table[name]?.run : table[name];
  return typeof fn === "function" ? fn : null;
}

module.exports = { plain, commandMeta, eventNames, handlerOf };
