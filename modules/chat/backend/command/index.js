// index.js
// Entry of the command layer: handleCommand({ ctx, llm }) -> outcome.

const { getBus } = require("../../../../shared/command");
const { createLog } = require("../../../../shared/log");
const {
  outcomeChat,
  routeNone,
  describeOutcome,
} = require("../../../../shared/obj/command");
const { visible, findCommand } = require("./guard");
const { route } = require("./route");
const { resolveTarget } = require("./resolve");
const { fill } = require("./fill");
const { pending } = require("./pending");
const { askUser, execute, offerCreate } = require("./steps");
const { resume } = require("./resume");

const log = createLog({ filename: __filename, topic: "command" });

// The agent only proposes a name; the app checks it. One retry, then fall to NONE.
async function pickRoute({ ctx, llm, commands }) {
  const first = await route({ ctx, llm, commands });
  const exists = (r) =>
    r.kind !== "cmd" ||
    findCommand({ commands, module: r.module, feature: r.feature });
  if (exists(first)) return first;
  log.say({
    task: "Retry",
    message: `unknown ${first.module}.${first.feature}`,
  });
  const notice = `"${first.module}.${first.feature}" does not exist. Pick from the list.`;
  const second = await route({ ctx, llm, commands, notice });
  return exists(second) ? second : routeNone();
}

async function runRoute({ ctx, llm, all, commands, route: picked }) {
  const { module, feature, target } = picked;
  const def = findCommand({ commands, module, feature });
  const found = await resolveTarget({ def, target });
  if (found.status !== "ok") return offerCreate({ ctx, llm, commands: all });
  const { candidates } = found;
  const filled = await fill({ def, message: ctx.message, candidates, llm });
  if (filled.kind === "ask") return askUser({ ctx, question: filled.question });
  return execute({ ctx, def, args: filled.args, candidates });
}

const FLOW = {
  chat: ({ route: r }) => outcomeChat({ content: r.content }),
  ask: ({ ctx, route: r }) => askUser({ ctx, question: r.question }),
  none: ({ ctx, llm, all }) => offerCreate({ ctx, llm, commands: all }),
  cmd: runRoute,
};

async function start({ ctx, llm }) {
  const all = getBus().list();
  const commands = visible(all);
  const picked = await pickRoute({ ctx, llm, commands });
  return FLOW[picked.kind]({ ctx, llm, all, commands, route: picked });
}

// A pending ASK without buttons: the next message completes the earlier one.
async function dispatch({ ctx, llm }) {
  const step = pending.take({ sessionId: ctx.sessionId });
  if (step?.type === "clarify") {
    const message = `${step.message}\n${ctx.message}`;
    return start({ ctx: { ...ctx, message }, llm });
  }
  if (step && ctx.answer) return resume({ ctx, llm, step });
  return start({ ctx, llm });
}

/** @param {{ ctx: object, llm: { ask: Function } }} args */
async function handleCommand({ ctx, llm }) {
  const outcome = await dispatch({ ctx, llm });
  log.say({ task: "Outcome", message: describeOutcome(outcome) });
  return outcome;
}

module.exports = { handleCommand };
