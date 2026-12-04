// steps.js
// Actions that end a turn: run a command, ask the user, offer an extension.

const { getBus } = require("../../../../shared/command");
const { createLog } = require("../../../../shared/log");
const {
  askOption,
  outcomeAsk,
  outcomeChat,
  outcomeDone,
} = require("../../../../shared/obj/command");
const { check, choiceOf, creatorOf } = require("./guard");
const { fill } = require("./fill");
const { pending } = require("./pending");
const text = require("./present");

const log = createLog({ filename: __filename, topic: "command" });
const nameOf = (def) => `${def.module}.${def.name}`;
const failure = ({ def, message }) =>
  outcomeDone({ content: text.failed({ def, message }) });

function stash({ ctx, step, question, options }) {
  pending.put({ sessionId: ctx.sessionId, step });
  return outcomeAsk({ question, options });
}

const askUser = ({ ctx, question }) =>
  stash({ ctx, question, step: { type: "clarify", message: ctx.message } });

/** @param {{ def: object, args: object, format?: Function }} args */
async function runIt({ def, args, format = text.done }) {
  try {
    const result = await getBus().run({
      module: def.module,
      name: def.name,
      args,
    });
    log.say({ task: "Run", message: nameOf(def) });
    return outcomeDone({ content: format({ def, args, result }) });
  } catch (error) {
    log.say({ task: "Fail", message: `${nameOf(def)}: ${error.message}` });
    return failure({ def, message: error.message });
  }
}

function askChoice({ ctx, def, args, candidates, choice }) {
  const options = choice.options.map((o, i) =>
    askOption({ id: `opt:${i}`, label: o.label, value: o.value }),
  );
  return stash({
    ctx,
    question: text.choice(choice),
    options: [...options, text.CANCEL],
    step: { type: "choice", def, args, key: choice.key, candidates, options },
  });
}

/** @param {{ ctx: object, def: object, args: object, candidates: object[] }} args */
function execute({ ctx, def, args, candidates }) {
  const bad = check({ def, args, candidates });
  if (bad) return failure({ def, message: bad });
  const choice = choiceOf({ def, args, candidates });
  if (choice) return askChoice({ ctx, def, args, candidates, choice });
  if (!def.danger) return runIt({ def, args });
  return stash({
    ctx,
    question: text.confirm({ def, args }),
    options: text.YES_NO,
    step: { type: "confirm", def, args },
  });
}

async function plainChat({ ctx, llm }) {
  const content = await llm.ask({ system: "", message: ctx.message });
  return outcomeChat({ content });
}

// Extension module frozen (no creator command) -> fall back to plain chat.
async function offerCreate({ ctx, llm, commands }) {
  if (!creatorOf(commands)) return plainChat({ ctx, llm });
  return stash({
    ctx,
    question: text.offerCreate(),
    options: text.CREATE_OPTIONS,
    step: { type: "create", message: ctx.message },
  });
}

// Created extensions stay OFF: the user reviews the code and enables it.
async function createExtension({ ctx, llm, commands, message }) {
  const own = { ...ctx, message };
  const def = creatorOf(commands);
  if (!def) return plainChat({ ctx: own, llm });
  const filled = await fill({ def, message, candidates: [], llm });
  if (filled.kind === "ask")
    return askUser({ ctx: own, question: filled.question });
  const bad = check({ def, args: filled.args, candidates: [] });
  if (bad) return failure({ def, message: bad });
  return runIt({ def, args: filled.args, format: text.created });
}

module.exports = {
  askUser,
  execute,
  runIt,
  offerCreate,
  plainChat,
  createExtension,
};
