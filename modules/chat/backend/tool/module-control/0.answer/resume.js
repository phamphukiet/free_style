// resume.js
// The user clicked a button: continue the stored step. 0 LLM calls, except
// "No" on the extension offer, which falls back to a plain chat answer.

const { getBus, outcomeChat } = require("../deps");
const { execute } = require("../5.act/execute");
const { runIt } = require("../5.act/run");
const { fill } = require("../3.fill/fill");
const { askUser } = require("../5.act/ask");
const { plainChat, createExtension } = require("../5.act/create");
const text = require("../present");
const { actOn, fillRun } = require("../2.resolve/rescue");
const isNo = (ctx) => ctx.answer === text.NO_ID;
const cancelled = () => outcomeChat({ content: text.cancelled() });

function onChoice({ ctx, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const args = { ...step.args, [step.key]: picked.value };
  return execute({ ctx, def: step.def, args, candidates: step.candidates });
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
  return execute({ ctx, def, args: filled.args, candidates });
}

// Several extensions matched: the click picks the object, then choose the action.
function onRescue({ ctx, llm, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const { pool, message } = step;
  return actOn({ ctx, llm, pool, hit: picked.value, message });
}

// Action buttons: the click picks the command for the known extension.
function onAction({ ctx, llm, step }) {
  const picked = step.options.find((o) => o.id === ctx.answer);
  if (isNo(ctx) || !picked) return cancelled();
  const own = { ...ctx, message: step.message };
  return fillRun({ ctx: own, llm, def: picked.value, hit: step.hit });
}

const HANDLERS = {
  choice: onChoice,
  confirm: onConfirm,
  create: onCreate,
  pick: onPick,
  rescue: onRescue,
  action: onAction,
};

/** @param {{ ctx: object, llm: object, step: object }} args */
const resume = ({ ctx, llm, step }) => HANDLERS[step.type]({ ctx, llm, step });

module.exports = { resume };
