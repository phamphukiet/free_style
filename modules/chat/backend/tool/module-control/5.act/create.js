// create.js
// "No existing feature does that": offer an extension, or fall back to chat.
// Created extensions stay OFF: the user reviews the code and enables it.

const { outcomeChat } = require("../deps");
const { creatorOf } = require("../4.guard/lookup");
const { check } = require("../4.guard/check");
const { fill } = require("../3.fill/fill");
const { runIt, failure } = require("./run");
const { stash, askUser } = require("./ask");
const text = require("../present");

async function plainChat({ ctx, llm }) {
  const content = await llm.ask({ system: "", message: ctx.message });
  return outcomeChat({ content });
}

// Extension module frozen (no creator command) -> plain chat.
async function offerCreate({ ctx, llm, commands }) {
  if (!creatorOf(commands)) return plainChat({ ctx, llm });
  return stash({
    ctx,
    question: text.offerCreate(),
    options: text.CREATE_OPTIONS,
    step: { type: "create", message: ctx.message },
  });
}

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

module.exports = { plainChat, offerCreate, createExtension };
