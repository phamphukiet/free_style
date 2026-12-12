// rescue.js
// The chosen command found nothing. Look for a related extension (local search,
// 0 calls). 0 hits -> null (caller offers create). Returns an outcome otherwise.

const { createLog, findEntitySearch, searchRequest } = require("../deps");
const { creatorOf, entitiesOf } = require("../4.guard/lookup");
const { fill } = require("../3.fill/fill");
const { execute } = require("../5.act/execute");
const { askUser } = require("../5.act/ask");
const { chooseAction } = require("./action");
const { askEntity, askAction } = require("./rescue-ask");

const log = createLog({ filename: __filename });
const LIMIT = 5;

function poolOf({ commands, from }) {
  const owner = creatorOf(commands)?.module;
  if (!owner || owner === from) return [];
  return commands.filter((def) => def.module === owner && !def.creator);
}

async function probe({ pool, query }) {
  const entity = entitiesOf({ def: pool[0] })[0]?.entity;
  const search = entity && findEntitySearch({ module: pool[0].module, entity });
  if (!search) return [];
  const found = await search(searchRequest({ entity, query, limit: LIMIT }));
  const list = Array.isArray(found) ? found : [];
  return list.map((c) => ({ ...c, entity }));
}

/** Fill the other values for a known extension, then guard + run. */
async function fillRun({ ctx, llm, def, hit }) {
  const candidates = [hit];
  const filled = await fill({ def, message: ctx.message, candidates, llm });
  if (filled.kind === "ask") return askUser({ ctx, question: filled.question });
  return execute({ ctx, def, args: filled.args, candidates });
}

/** Known extension: choose the action, or show action buttons. */
async function actOn({ ctx, llm, pool, hit, message }) {
  const own = { ...ctx, message };
  const def = await chooseAction({ ctx: own, llm, pool, hit });
  if (!def) return askAction({ ctx: own, pool, hit });
  return fillRun({ ctx: own, llm, def, hit });
}

/** @param {{ ctx: object, llm: object, commands: object[], from: string, target: string }} args */
async function rescueRoute({ ctx, llm, commands, from, target }) {
  const pool = poolOf({ commands, from });
  if (pool.length === 0) return null;
  const query = target || ctx.message;
  const hits = await probe({ pool, query });
  log.say({ task: "Probe", message: `"${query}" -> ${hits.length}` });
  if (hits.length === 0) return null;
  if (hits.length > 1) return askEntity({ ctx, pool, hits });
  return actOn({ ctx, llm, pool, hit: hits[0], message: ctx.message });
}

module.exports = { rescueRoute, actOn, fillRun };
