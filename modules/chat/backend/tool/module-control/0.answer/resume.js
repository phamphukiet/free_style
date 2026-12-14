// resume.js
// The user clicked a button: continue the stored step. 0 LLM calls, except
// "No" on the extension offer, which falls back to a plain chat answer.

const { getBus, outcomeChat } = require("../deps");
const { execute } = require("../5.act/execute");
const { runIt } = require("../5.act/run");
const { fill } = require("../3.fill/fill");
const { findCommand } = require("../4.guard/lookup");
const { askUser } = require("../5.act/ask");
const { plainChat, createExtension } = require("../5.act/create");
const text = require("../present");
const isNo = (ctx) => ctx.answer === text.NO_ID;
const cancelled = () => outcomeChat({ content: text.cancelled() });

function onChoice({ ctx, llm, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const args = { ...step.args, [step.key]: picked.value };
  return execute({
    ctx,
    llm,
    def: step.def,
    args,
    candidates: step.candidates,
  });
}

function onConfirm({ ctx, step }) {
  return isNo(ctx) ? cancelled() : runIt({ def: step.def, args: step.args });
}

function onCreate({ ctx, llm, step }) {
  if (isNo(ctx))
    return plainChat({ ctx: { ...ctx, message: step.message }, llm });
  const commands = getBus().list();
  return createExtension({ ctx, llm, commands, message: step.message });
}

// Button click after "no match": fill the other values with the picked item only.
async function onPick({ ctx, llm, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const candidates = step.candidates.filter((c) => c.id === picked.value);
  const { def, message } = step;
  const filled = await fill({ def, message, candidates, llm });
  if (filled.kind === "ask")
    return askUser({ ctx: { ...ctx, message }, question: filled.question });
  return execute({
    ctx: { ...ctx, message },
    llm,
    def,
    args: filled.args,
    candidates,
  });}

// A button of the "otherwise" question: run the picked command.
// Creator: build a new item from the message. Others: fill with the same candidates.
async function onOtherwise({ ctx, llm, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const { message, candidates, module } = step;
  const own = { ...ctx, message };
  const commands = getBus().list();
  const def = findCommand({ commands, module, action: picked.value });
  if (!def) return cancelled();
  if (def.creator) return createExtension({ ctx: own, llm, commands, message });
  const filled = await fill({ def, message, candidates, llm });
  if (filled.kind === "ask")
    return askUser({ ctx: own, question: filled.question });
  return execute({ ctx: own, llm, def, args: filled.args, candidates });
}

const HANDLERS = {
  choice: onChoice,
  confirm: onConfirm,
  create: onCreate,
  pick: onPick,
  otherwise: onOtherwise,
};

/** @param {{ ctx: object, llm: object, step: object }} args */
const resume = ({ ctx, llm, step }) => HANDLERS[step.type]({ ctx, llm, step });

module.exports = { resume };
