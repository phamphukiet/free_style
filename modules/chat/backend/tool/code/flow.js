// flow.js
// READ THIS FIRST. One turn, at most MAX_ROUNDS LLM calls:
//   ask -> parse -> chat | ask | reads (next round) | writes (guard, confirm, run)

const { createLog, outcomeChat, askUser } = require("./deps");
const { createEnv } = require("./env");
const { buildTree } = require("./1.tree/tree");
const { systemOf } = require("./2.ask/prompt");
const { parseReply } = require("./3.parse/parse");
const { itemsOf } = require("./4.guard/plan");
const { opOf } = require("./ops/table");
const { observe } = require("./5.act/run");
const { commit } = require("./5.act/commit");
const text = require("./5.act/present");

const MAX_ROUNDS = 2;
const log = createLog({ filename: __filename });

const isObserve = (action) => opOf(action.op)?.kind === "observe";
const joinText = (...parts) => parts.filter(Boolean).join("\n\n");

const END = {
  chat: ({ parsed }) =>
    outcomeChat({ content: parsed.text || text.emptyReply() }),
  ask: ({ ctx, parsed }) => askUser({ ctx, question: parsed.text }),
};

async function askRound({ ctx, llm, tree, round, carry }) {
  const system = systemOf({ tree, last: round === MAX_ROUNDS });
  const raw = String((await llm.ask({ system, message: joinText(ctx.message, carry) })) ?? "");
  log.say({ task: "Reply", message: `round=${round} chars=${raw.length}` });
  return parseReply({ text: raw });
}

function onActions({ ctx, env, actions, last }) {
  const reads = actions.filter(isObserve);
  const writes = actions.filter((action) => !isObserve(action));
  if (reads.length === 0) return { outcome: commit({ ctx, actions: writes, env }) };
  if (last) return { outcome: outcomeChat({ content: text.needMoreReading() }) };
  const results = observe({ items: reads.flatMap(itemsOf), env });
  const note = writes.length > 0 ? text.skippedWrites() : "";
  return { carry: joinText(text.readResults(results), note) };
}

function advance({ ctx, env, parsed, last }) {
  if (parsed.kind === "actions")
    return onActions({ ctx, env, actions: parsed.actions, last });
  return { outcome: END[parsed.kind]({ ctx, parsed }) };
}

/** @param {{ ctx: object, llm: object, root: string }} args */
async function runFlow({ ctx, llm, root }) {
  const env = createEnv({ root });
  const tree = buildTree({ root });
  let carry = "";
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const parsed = await askRound({ ctx, llm, tree, round, carry });
    const step = advance({ ctx, env, parsed, last: round === MAX_ROUNDS });
    if (step.outcome) return step.outcome;
    carry = joinText(carry, step.carry);
  }
  return outcomeChat({ content: text.needMoreReading() });
}

module.exports = { runFlow };