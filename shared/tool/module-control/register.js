// register.js
// Write side of lookup.js.

const { registerCapability } = require("../../core/capability-registry.js");
const { SEARCH_KIND, HANDLER_KIND } = require("./lookup");

/** @param {{ module: string, entity: string, search: Function }} args */
const registerEntitySearch = ({ module, entity, search }) =>
  registerCapability({
    kind: SEARCH_KIND,
    id: `${module}.${entity}`,
    fn: search,
  });

/** @param {{ module: string, name: string, handler: Function }} args */
const registerHandler = ({ module, name, handler }) =>
  registerCapability({
    kind: HANDLER_KIND,
    id: `${module}.${name}`,
    fn: handler,
  });

module.exports = { registerEntitySearch, registerHandler };
