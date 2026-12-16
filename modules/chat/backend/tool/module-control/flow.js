// flow.js
// READ THIS FIRST. One chat turn (call = LLM call, limit 4 per minute):
//
//   0.answer   user clicked a button?          resume the stored step    0 calls
//   1.route    CHAT | ASK | NONE | [m, a, t]   pick module + action      1 call
//   2.resolve  target keywords -> candidates   owner module searches     0 calls
//   fallback   NONE or no match -> route again 1 call, fallback module only
//   3.fill     values for ONE command          fill the arguments        1 call
//   4.guard / 5.act                            validate, then run/ask    0 calls

const { getBus, createLog, outcomeChat, describeOutcome } = require("./deps");
const { pending } = require("./0.answer/pending");
const { resume } = require("./0.answer/resume");
const { pickRoute } = require("./1.route/pick");
const { resolveTarget } = require("./2.resolve/resolve");
const { poolOf, fallbackRoute } = require("./fallback");
const { fill } = require("./3.fill/fill");
const { visible, findCommand } = require("./4.guard/lookup");
const { askUser, askPick } = require("./5.act/ask");
const { execute } = require("./5.act/execute");
const { offerCreate, plainChat } = require("./5.act/create");

const log = createLog({ filename: __filename });

const hasChoices = (found) =>
  found.status === "empty" && found.choices.length > 0;

async function fillRun({ ctx, llm, def, candidates }) {
  const filled = await fill({ def, message: ctx.message, candidates, llm }); // step 3
  if (filled.kind === "ask") return askUser({ ctx, question: filled.question });
  return execute({ ctx, llm, def, args: filled.args, candidates });
}

// Steps 2 -> 5 for a picked command. `miss` runs when nothing matches.
async function runRoute({ ctx, llm, all, pool, route, miss }) {
  const { module, action, target } = route;
  const def = findCommand({ commands: pool, module, action });
  if (!def) return miss();
  if (def.creator) return offerCreate({ ctx, llm, commands: all });
  const found = await resolveTarget({ def, target });
  log.say({
    task: "Found",
    message: `${module}.${action} status=${found.status} choices=${found.choices.length}`,
  });
  if (hasChoices(found))
    return askPick({ ctx, def, entity: found.missing, choices: found.choices });
  if (found.status !== "ok") return miss();
  return fillRun({ ctx, llm, def, candidates: found.candidates });
}

const COMMON = {
  chat: ({ route }) => outcomeChat({ content: route.content }),
  ask: ({ ctx, route }) => askUser({ ctx, question: route.question }),
};

// The second route call. Last stop: a plain chat answer.
const FALLBACK_KIND = {
  ...COMMON,
  none: ({ ctx, llm }) => plainChat({ ctx, llm }),
  cmd: ({ ctx, llm, all, pool, route }) =>
    runRoute({
      ctx,
      llm,
      all,
      pool,
      route,
      miss: () => plainChat({ ctx, llm }),
    }),
};

async function fallback({ ctx, llm, all }) {
  const pool = poolOf(all);
  if (pool.length === 0) return plainChat({ ctx, llm });
  const route = await fallbackRoute({ ctx, llm, pool });
  return FALLBACK_KIND[route.kind]({ ctx, llm, all, pool, route });
}

const BY_KIND = {
  ...COMMON,
  none: ({ ctx, llm, all }) => fallback({ ctx, llm, all }),
  cmd: ({ ctx, llm, all, commands, route }) =>
    runRoute({
      ctx,
      llm,
      all,
      pool: commands,
      route,
      miss: () => fallback({ ctx, llm, all }),
    }),
};

// Step 1 for a fresh message.
const routeOnly = require("./route-only");
async function start({ ctx, llm }) {
  const all = getBus().list();
  const commands = visible(all);
  const route = await pickRoute({ ctx, llm, commands });
  if (route.kind === "cmd" && routeOnly.enabled())
    return routeOnly.show({ route });
  return BY_KIND[route.kind]({ ctx, llm, all, commands, route });
}

// Step 0: a stored question decides between "answer" and "fresh message".
async function dispatch({ ctx, llm }) {
  const step = pending.take({ sessionId: ctx.sessionId });
  if (step?.type === "clarify") {
    const message = `${step.message}\nUser answered: ${ctx.message}`;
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
