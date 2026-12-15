// commit.js
// Writes of one turn: guard the whole batch, ask when something is dangerous, then run.

const { createLog, stash, outcomeChat, outcomeDone } = require("../deps");
const { buildPlan } = require("../4.guard/plan");
const { runPlan } = require("./run");
const text = require("./present");

const log = createLog({ filename: __filename });

/** @param {{ ctx: object, actions: object[], env: object, confirmed?: boolean }} args */
function commit({ ctx, actions, env, confirmed = false }) {
  const plan = buildPlan({ actions, env });
  const info = plan.ok
    ? `ops=${plan.items.length} danger=${plan.danger}`
    : plan.error;
  log.say({ task: "Plan", message: info });
  if (!plan.ok) return outcomeChat({ content: text.planFailed(plan.error) });
  if (plan.danger && !confirmed)
    return stash({
      ctx,
      question: text.confirm(plan),
      options: text.YES_NO,
      step: { type: "code-confirm", actions, seen: [...env.seen] },
    });
  return outcomeDone({ content: runPlan({ plan, env }) });
}

module.exports = { commit };
