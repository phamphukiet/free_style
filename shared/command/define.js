// define.js
// defineCommands: a module's command file shrinks to labels + args.
// `run` finds the handler the module exposed; module frozen or not ready -> clear error.

const { findHandler } = require("../tool/module-control/lookup");

function runHandler({ module, name, args }) {
  const handler = findHandler({ module, name });
  if (!handler) throw new Error(`${module}.${name} is not ready`);
  return handler(args);
}

/** @param {{ module: string, commands: Record<string, object> }} args */
function defineCommands({ module, commands }) {
  return Object.fromEntries(
    Object.entries(commands).map(([name, def]) => [
      name,
      {
        runIn: "main",
        ...def,
        run: (args) => runHandler({ module, name, args }),
      },
    ]),
  );
}

module.exports = { defineCommands };
