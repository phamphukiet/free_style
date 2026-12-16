// define.js
// defineCommands: a module's command file shrinks to labels + args.
// `run` finds the handler the module exposed; module frozen or not ready -> clear error.

const { findHandler } = require("../tool/module-control/lookup");
const { ACTIONS } = require("./actions");

function runHandler({ module, name, args }) {
  const handler = findHandler({ module, name });
  if (!handler) throw new Error(`${module}.${name} is not ready`);
  return handler(args);
}

function assertAction({ module, name }) {
  if (ACTIONS.includes(name)) return;
  throw new Error(
    `${module}.${name}: action must be one of ${ACTIONS.join(", ")}`,
  );
}

function defineCommands({ module, about, commands }) {
  return Object.fromEntries(
    Object.entries(commands).map(([name, def]) => {
      assertAction({ module, name });
      return [
        name,
        {
          runIn: "main",
          about,
          ...def,
          run: (args) => runHandler({ module, name, args }),
        },
      ];
    }),
  );
}

module.exports = { defineCommands };
