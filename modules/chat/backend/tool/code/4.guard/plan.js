// plan.js
// Whole-batch validation before anything is written (atomic): one bad op = nothing runs.

const { opOf } = require("../ops/table");
const { resolveInside, relOf } = require("./path");
const { createSim } = require("./sim");

const MAX_OPS = 20;
const MAX_CHARS = 200_000;

const fail = (error) => ({ ok: false, error });

/** One action -> one item per path. */
const itemsOf = (action) =>
  action.paths
    ? action.paths.map((target) => ({ op: action.op, target }))
    : [{ op: action.op, target: action.path, content: action.content }];

function prepare({ item, env, sim }) {
  const op = opOf(item.op);
  if (!op) return `Unknown action "@${item.op}"`;
  if (op.kind !== "write")
    return `"@${item.op}" cannot be part of a write plan`;
  item.full = resolveInside({ root: env.root, target: item.target });
  item.rel = relOf(env.root, item.full);
  const error = op.check({ item, sim });
  if (!error) op.apply({ item, sim });
  return error;
}

function firstError({ items, env, sim }) {
  for (const item of items) {
    try {
      const error = prepare({ item, env, sim });
      if (error) return error;
    } catch (error) {
      return error.message;
    }
  }
  return null;
}

/** @param {{ actions: object[], env: object }} args */
function buildPlan({ actions, env }) {
  const items = actions.flatMap(itemsOf);
  if (items.length === 0) return fail("No actions to run");
  if (items.length > MAX_OPS)
    return fail(`Too many operations (max ${MAX_OPS})`);
  const chars = items.reduce((sum, i) => sum + (i.content?.length ?? 0), 0);
  if (chars > MAX_CHARS)
    return fail(`Content too large (max ${MAX_CHARS} chars)`);
  const error = firstError({ items, env, sim: createSim({ seen: env.seen }) });
  if (error) return fail(error);
  const danger = items.some((item) => opOf(item.op).danger);
  return { ok: true, items, danger };
}

module.exports = { buildPlan, itemsOf };
