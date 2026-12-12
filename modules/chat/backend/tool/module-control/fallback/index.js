// index.js
// The single fallback gate: a second route call with its own prompt.
// The module is found by its `fallback` flag, never by name.

const { createLog, findEntitySearch, searchRequest } = require("../deps");
const { entitiesOf } = require("../4.guard/lookup");
const { pickRoute } = require("../1.route/pick");
const { systemOf } = require("./prompt");

const log = createLog({ filename: __filename });
const LIMIT = 20;

const poolOf = (commands) => commands.filter((def) => def.fallback);

// Names of existing items, so the agent can target one instead of creating a copy.
async function namesOf({ pool }) {
  const def = pool.find((d) => entitiesOf({ def: d }).length > 0);
  if (!def) return [];
  const { entity } = entitiesOf({ def })[0];
  const search = findEntitySearch({ module: def.module, entity });
  if (!search) return [];
  const found = await search(
    searchRequest({ entity, limit: LIMIT, all: true }),
  );
  return (Array.isArray(found) ? found : []).map((c) => c.label);
}

/** @param {{ ctx: object, llm: object, pool: object[] }} args */
async function fallbackRoute({ ctx, llm, pool }) {
  const names = await namesOf({ pool });
  log.say({ task: "Fallback", message: `items=${names.length}` });
  const build = ({ notice }) => systemOf({ commands: pool, names, notice });
  return pickRoute({ ctx, llm, commands: pool, build });
}

module.exports = { poolOf, fallbackRoute };
