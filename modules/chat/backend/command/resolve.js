// resolve.js
// target keywords -> candidates. 0 LLM calls. The module that owns the command
// owns the entity search: capability service "<module>".search({ query, limit }).

const { getService } = require("../../../../shared/core/capability-registry");
const { createLog } = require("../../../../shared/log");
const { resolved } = require("../../../../shared/obj/command");
const { entityKeyOf } = require("./guard");

const log = createLog({ filename: __filename, topic: "command" });
const LIMIT = 5;

/** @param {{ def: object, target: string }} args */
async function resolveTarget({ def, target }) {
  if (entityKeyOf({ def }) === null) return resolved({ status: "ok" });
  const service = getService({ id: def.module, needs: ["search"] });
  if (!service) return resolved({ status: "unavailable" });
  const found = await service.search({ query: target, limit: LIMIT });
  const candidates = Array.isArray(found) ? found.slice(0, LIMIT) : [];
  log.say({
    task: "Resolve",
    message: `${def.module}.${def.name} "${target}" -> ${candidates.length}`,
  });
  return resolved({
    status: candidates.length > 0 ? "ok" : "empty",
    candidates,
  });
}

module.exports = { resolveTarget };
