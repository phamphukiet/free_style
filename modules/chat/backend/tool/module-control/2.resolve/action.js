// action.js
// The extension is already known. Only the ACTION is open: one small call,
// reply = a command name. Unknown reply -> null (caller shows buttons).

const { createLog } = require("../deps");

const log = createLog({ filename: __filename });

const linesOf = (pool) => pool.map((def) => `${def.name}  ${def.label}`);

/** @param {{ ctx: object, llm: object, pool: object[], hit: object }} args */
async function chooseAction({ ctx, llm, pool, hit }) {
  const system = [
    `The user talks about the existing ${hit.entity} "${hit.label}".`,
    "Reply with ONE word: the name of the command that fits the user's intent.",
    ...linesOf(pool),
  ].join("\n");
  const raw = String((await llm.ask({ system, message: ctx.message })) ?? "");
  const def = pool.find((d) => new RegExp(`\\b${d.name}\\b`, "i").test(raw));
  log.say({
    task: "Action",
    message: `${hit.id} -> ${def?.name ?? "unknown"}`,
  });
  return def ?? null;
}

module.exports = { chooseAction };
