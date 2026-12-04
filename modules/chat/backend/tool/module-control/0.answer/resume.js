// resume.js
// The user clicked a button: continue the stored step. 0 LLM calls, except
// "No" on the extension offer, which falls back to a plain chat answer.

const { getBus, outcomeChat } = require("../deps");
const { execute } = require("../5.act/execute");
const { runIt } = require("../5.act/run");
const { plainChat, createExtension } = require("../5.act/create");
const text = require("../present");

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

const HANDLERS = { choice: onChoice, confirm: onConfirm, create: onCreate };

/** @param {{ ctx: object, llm: object, step: object }} args */
const resume = ({ ctx, llm, step }) => HANDLERS[step.type]({ ctx, llm, step });

module.exports = { resume };
