// index.js
// Second chance for a command whose args were rejected: another action of the
// SAME module. Knows no module or action names; the labels carry the meaning.
// Pool excludes the failed command, tried ones, creators and danger commands.

const { getBus, createLog } = require("../deps");
const { pickRoute } = require("../1.route/pick");
const { findCommand } = require("../4.guard/lookup");
const { systemOf } = require("./prompt");

const log = createLog({ filename: __filename });

const poolOf = ({ commands, def, tried }) =>
  commands.filter(
    (c) =>
      c.module === def.module &&
      c.name !== def.name &&
      !tried.includes(c.name) &&
      !c.creator &&
      !c.danger,
  );

/** @param {{ ctx: object, llm: object, def: object, reason: string, tried?: string[] }} args
 *  @returns {Promise<object|null>} the command to offer, or null */
async function otherwiseRoute({ ctx, llm, def, reason, tried = [] }) {
  const pool = poolOf({ commands: getBus().list(), def, tried });
  if (pool.length === 0) return null;
  const build = ({ notice }) =>
    systemOf({ commands: pool, def, reason, notice });
  const route = await pickRoute({ ctx, llm, commands: pool, build });
  const next =
    route.kind === "cmd"
      ? findCommand({
          commands: pool,
          module: route.module,
          action: route.action,
        })
      : null;
  log.say({
    task: "Otherwise",
    message: `${def.module}.${def.name} -> ${next?.name ?? "none"}`,
  });
  return next;
}

module.exports = { otherwiseRoute };