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
  toSchema,
  onEmptyOf,
} = require("../deps");
const { entitiesOf } = require("../4.guard/lookup");
const LIST_LIMIT = 5;
const log = createLog({ filename: __filename });
const LIMIT = 5;
const miss = (status) => ({ status, list: [] });

async function callSearch({ search, entity, target, known, all = false }) {
  const limit = all ? LIST_LIMIT : LIMIT;
  try {
    const request = searchRequest({ entity, query: target, limit, known, all });
    const found = await search(request);
    return Array.isArray(found) ? found.slice(0, limit) : [];
  } catch (error) {
    log.say({ task: "Fail", message: `search ${entity}: ${error.message}` });
    return null;
  }
}

async function searchEntity({ def, entity, target, known, all = false }) {
  const search = findEntitySearch({ module: def.module, entity });
  if (!search) return miss("unavailable");
  const found = await callSearch({ search, entity, target, known, all });
  if (found === null) return miss("unavailable");
  const list = found.map((c) => ({ ...c, entity }));
  log.say({
    task: "Resolve",
    message: `${def.module}.${def.name} ${entity} "${target}" -> ${list.length}`,
  });
  return { status: list.length > 0 ? "ok" : "empty", list };
}

async function listChoices({ def, entity, key }) {
  if (onEmptyOf(toSchema(def.args)[key]) !== "list") return [];
  const all = await searchEntity({
    def,
    entity,
    target: "",
    known: [],
    all: true,
  });
  return all.list;
}

async function resolveTarget({ def, target }) {
  const candidates = [];
    for (const { key, entity } of entitiesOf({ def })) {
      log.say({
        task: "Entity",
        message: `${key}=${entity} target="${target}"`,
      });
      const step = await searchEntity({
        def,
        entity,
        target,
        known: candidates,
      });
      log.say({
        task: "Status",
        message: `${entity} ${step.status} found=${step.list.length}`,
      });
      if (step.status !== "ok") {
        const choices =
          step.status === "empty"
            ? await listChoices({ def, entity, key })
            : [];
        return resolved({
          status: step.status,
          candidates,
          missing: entity,
          choices,
        });
      }
      candidates.push(...step.list);
    }
  return resolved({ status: "ok", candidates });
}

module.exports = { resolveTarget };
