// resume.js
// The user clicked Yes/No on a stored plan. 0 LLM calls. The plan is re-guarded
// before running because files may have changed since the question.

const { outcomeChat } = require("../deps");
const { createEnv } = require("../env");
const { commit } = require("../5.act/commit");
const text = require("../5.act/present");

/** @param {{ ctx: object, step: object, root: string }} args */
function resume({ ctx, step, root }) {
  if (ctx.answer === text.NO_ID)
    return outcomeChat({ content: text.cancelled() });
  const env = createEnv({ root, seen: step.seen });
  return commit({ ctx, actions: step.actions, env, confirmed: true });
}

module.exports = { resume };
