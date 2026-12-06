// lookup.js
// Where chat (and defineCommands) find what a module exposed. Read-only.
// Missing capability = module frozen or feature absent -> callers fall back.

const { getCapability } = require("../../core/capability-registry.js");

const SEARCH_KIND = "entity-search";
const HANDLER_KIND = "command-handler";

/** @param {{ module: string, entity: string }} args */
const findEntitySearch = ({ module, entity }) =>
  getCapability({ kind: SEARCH_KIND, id: `${module}.${entity}` })?.fn ?? null;

/** @param {{ module: string, name: string }} args */
const findHandler = ({ module, name }) =>
  getCapability({ kind: HANDLER_KIND, id: `${module}.${name}` })?.fn ?? null;

module.exports = { SEARCH_KIND, HANDLER_KIND, findEntitySearch, findHandler };
