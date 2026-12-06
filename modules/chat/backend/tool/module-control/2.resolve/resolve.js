// resolve.js
// target keywords -> candidates, one search per entity variable. 0 LLM calls.
// The module that owns the command owns the search: capability service
// "<module>".search({ entity, query, limit, known }).
// `known` = candidates of entities resolved earlier (models depend on the chosen key).

const {
  findEntitySearch,
  createLog,
  resolved,
  searchRequest,
} = require("../deps");
const { entitiesOf } = require("../4.guard/lookup");

const log = createLog({ filename: __filename });
const LIMIT = 5;
const miss = (status) => ({ status, list: [] });

async function callSearch({ search, entity, target, known }) {
  try {
    const request = searchRequest({
      entity,
      query: target,
      limit: LIMIT,
      known,
    });
    const found = await search(request);
    return Array.isArray(found) ? found.slice(0, LIMIT) : [];
  } catch (error) {
    log.say({ task: "Fail", message: `search ${entity}: ${error.message}` });
    return null;
  }
}

async function searchEntity({ def, entity, target, known }) {
  const search = findEntitySearch({ module: def.module, entity });
  if (!search) return miss("unavailable");
  const found = await callSearch({ search, entity, target, known });
  if (found === null) return miss("unavailable");
  const list = found.map((c) => ({ ...c, entity }));
  log.say({
    task: "Resolve",
    message: `${def.module}.${def.name} ${entity} "${target}" -> ${list.length}`,
  });
  return { status: list.length > 0 ? "ok" : "empty", list };
}

/** @param {{ def: object, target: string }} args */
async function resolveTarget({ def, target }) {
  const candidates = [];
  for (const { entity } of entitiesOf({ def })) {
    const step = await searchEntity({ def, entity, target, known: candidates });
    if (step.status !== "ok") {
      return resolved({ status: step.status, candidates, missing: entity });
    }
    candidates.push(...step.list);
  }
  return resolved({ status: "ok", candidates });
}

module.exports = { resolveTarget };
