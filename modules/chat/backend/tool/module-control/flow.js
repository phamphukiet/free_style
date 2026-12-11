// flow.js
// READ THIS FIRST. One chat turn, in order (call = LLM call, limit 4 per minute):
//
//   0.answer   user clicked a button?          resume the stored step    0 calls
//   1.route    CHAT | ASK | NONE | [m, f, t]   pick the command          1 call
//   2.resolve  target keywords -> candidates   owner module searches     0 calls
//   3.fill     values for ONE command          fill the arguments        1 call
//   4.guard    command exists, args valid, value in options              0 calls
//   5.act      run it | ask the user | offer an extension                0 calls
//
// CHAT = 1 call, command = 2 calls, new extension = 3 calls.

const { getBus, createLog, outcomeChat, describeOutcome } = require("./deps");
const { pending } = require("./0.answer/pending");
const { resume } = require("./0.answer/resume");
const { pickRoute } = require("./1.route/pick");
const { resolveTarget } = require("./2.resolve/resolve");
const { rescueRoute } = require("./2.resolve/rescue");
const { fill } = require("./3.fill/fill");
const { visible, findCommand } = require("./4.guard/lookup");
const { askUser, askPick } = require("./5.act/ask");
const { execute } = require("./5.act/execute");
const { offerCreate } = require("./5.act/create");

const log = createLog({ filename: __filename });
const text = require("./present");
const partial = (found) =>
  found.status === "empty" && found.candidates.length > 0;

const hasChoices = (found) =>
  found.status === "empty" && found.choices.length > 0;

// Nothing matched: try the extension commands once, else offer to create one.
async function rescue({ ctx, llm, all, commands, def, target }) {
  const next = await rescueRoute({
    ctx,
    llm,
    commands: all,
    from: def.module,
    target,
  });
  if (!next) return offerCreate({ ctx, llm, commands: all });
  if (next.kind === "ask") return askUser({ ctx, question: next.question });
  return runRoute({ ctx, llm, all, commands, route: next });
}

// Steps 2 -> 5 for the command the router picked.
async function runRoute({ ctx, llm, all, commands, route }) {
  const { module, feature, target } = route;
  const def = findCommand({ commands, module, feature });
  const found = await resolveTarget({ def, target });
  log.say({
    task: "Found",
    message: `${module}.${feature} status=${found.status} missing=${found.missing || "none"} choices=${found.choices.length}`,
  });
  if (partial(found))
    return askUser({
      ctx,
      question: text.noMatch({ entity: found.missing }),
    });
  if (hasChoices(found))
    return askPick({
      ctx,
      def,
      entity: found.missing,
      choices: found.choices,
    });
  if (found.status === "empty")
    return rescue({ ctx, llm, all, commands, def, target });
  if (found.status !== "ok") return offerCreate({ ctx, llm, commands: all });
  const { candidates } = found;
  const filled = await fill({ def, message: ctx.message, candidates, llm }); // step 3
  if (filled.kind === "ask") return askUser({ ctx, question: filled.question });
  return execute({ ctx, def, args: filled.args, candidates }); // steps 4 + 5
}

const BY_KIND = {
  chat: ({ route }) => outcomeChat({ content: route.content }),
  ask: ({ ctx, route }) => askUser({ ctx, question: route.question }),
  none: ({ ctx, llm, all }) => offerCreate({ ctx, llm, commands: all }),
  cmd: runRoute,
};

// Step 1 for a fresh message.
async function start({ ctx, llm }) {
  const all = getBus().list();
  const commands = visible(all);
  const route = await pickRoute({ ctx, llm, commands });
  return BY_KIND[route.kind]({ ctx, llm, all, commands, route });
}

// Step 0: a stored question decides between "answer" and "fresh message".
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
