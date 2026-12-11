const { createLog, findEntitySearch, searchRequest } = require("../deps");
const { creatorOf, findCommand, entitiesOf } = require("../4.guard/lookup");
const { route } = require("../1.route/route");

const log = createLog({ filename: __filename });
const LIMIT = 5;

function poolOf({ commands, from }) {
  const owner = creatorOf(commands)?.module;
  if (!owner || owner === from) return [];
  return commands.filter((def) => def.module === owner && !def.creator);
}

// Entity kind the pool commands act on (e.g. "extension").
const entityOfPool = (pool) => entitiesOf({ def: pool[0] })[0]?.entity;

async function probe({ pool, target }) {
  const entity = entityOfPool(pool);
  const search = entity && findEntitySearch({ module: pool[0].module, entity });
  if (!search) return [];
  const found = await search(
    searchRequest({ entity, query: target, limit: LIMIT }),
  );
  return Array.isArray(found) ? found : [];
}

const noticeOf = (names) =>
  `No app feature matched. These extensions look related: ${names.join(", ")}. ` +
  "Pick ONLY from the listed commands, with target = one of these names, or reply NONE.";

/** @param {{ ctx: object, llm: object, commands: object[], from: string, target: string }} args */
async function rescueRoute({ ctx, llm, commands, from, target }) {
  const pool = poolOf({ commands, from });
  if (pool.length === 0) return null;
  const hits = await probe({ pool, target });
  log.say({ task: "Probe", message: `"${target}" -> ${hits.length}` });
  if (hits.length === 0) return null;
  const notice = noticeOf(hits.map((h) => h.label));
  const next = await route({ ctx, llm, commands: pool, notice });
  const ok =
    next.kind === "ask" ||
    (next.kind === "cmd" &&
      findCommand({
        commands: pool,
        module: next.module,
        feature: next.feature,
      }));
  log.say({
    task: "Rescue",
    message: `from=${from} -> ${ok ? next.kind : "none"}`,
  });
  return ok ? next : null;
}

module.exports = { rescueRoute };
