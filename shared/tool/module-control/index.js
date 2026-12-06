// index.js
// What a module calls ONCE in its backend to be controllable from chat.
//
//   expose({
//     module: "settings",
//     entities: { setting: { list, fieldsOf, toCandidate } },  // chat step 2.resolve
//     handlers: { set: ({ setting, value }) => ... },          // chat step 5.act
//   })
//
// The module only knows: list its items, map an item to a Candidate, do the action.
// Search, scoring, registration and logs are shared.

const { createLog } = require("./log");
const { createEntitySearch } = require("./search/build");
const { registerEntitySearch, registerHandler } = require("./register");

const log = createLog({ filename: __filename });

/** @param {{ module: string, entities?: object, handlers?: object }} args */
function expose({ module, entities = {}, handlers = {} }) {
  Object.entries(entities).forEach(([entity, config]) =>
    registerEntitySearch({
      module,
      entity,
      search: createEntitySearch({ entity, ...config }),
    }),
  );
  Object.entries(handlers).forEach(([name, handler]) =>
    registerHandler({ module, name, handler }),
  );
  log.say({
    task: "Expose",
    message: `${module} entities=[${Object.keys(entities)}] handlers=[${Object.keys(handlers)}]`,
  });
}

module.exports = { expose, createEntitySearch };
