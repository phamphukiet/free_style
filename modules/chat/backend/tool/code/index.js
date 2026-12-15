// index.js
// Entry: one chat turn for the Explorer tab. Orchestration only.

const fs = require("fs");
const { createLog, pending, workspaceOf, outcomeChat } = require("./deps");
const { runFlow } = require("./flow");
const { resume } = require("./0.answer/resume");
const text = require("./5.act/present");

const MODULE_ID = "explorer";
const log = createLog({ filename: __filename });

const accepts = ({ ctx }) => ctx.module === MODULE_ID;

function rootOf() {
  const root = workspaceOf();
  return root && fs.existsSync(root) ? root : null;
}

/** @param {{ ctx: object, llm: { ask: Function } }} args */
async function handleCode({ ctx, llm }) {
  const root = rootOf();
  if (!root) return outcomeChat({ content: text.noWorkspace() });
  const step = pending.take({ sessionId: ctx.sessionId });
  log.say({
    task: "Start",
    message: `step=${step?.type ?? "none"} answer=${ctx.answer ?? "none"}`,
  });
  if (step?.type === "code-confirm" && ctx.answer)
    return resume({ ctx, step, root });
  const clarified = step?.type === "clarify";
  const message = clarified
    ? `${step.message}\nUser answered: ${ctx.message}`
    : ctx.message;
  return runFlow({
    ctx: { ...ctx, message },
    llm,
    root,
    asks: clarified ? (step.asks ?? 1) : 0,
  });
}

module.exports = { handleCode, accepts, MODULE_ID };
