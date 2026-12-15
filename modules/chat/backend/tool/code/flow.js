// flow.js
// READ THIS FIRST. One turn, at most MAX_ROUNDS LLM calls:
//   ask -> parse -> chat | ask | reads (next round) | writes (guard, confirm, run)

const { createLog, outcomeChat, stash } = require("./deps");
const { createEnv } = require("./env");
const { buildTree } = require("./1.tree/tree");
const { systemOf } = require("./2.ask/prompt");
const { parseReply } = require("./3.parse/parse");
const { itemsOf } = require("./4.guard/plan");
const { opOf } = require("./ops/table");
const { observe } = require("./5.act/run");
const { commit } = require("./5.act/commit");
const { preread } = require("./5.act/preread");
const text = require("./5.act/present");
const MAX_ROUNDS = 2;
const log = createLog({ filename: __filename });
const isObserve = (action) => opOf(action.op)?.kind === "observe";
const joinText = (...parts) => parts.filter(Boolean).join("\n\n");
const { splitAsk } = require("./3.parse/ask");
const MAX_ASKS = 0;
const canAsk = (asks) => asks < MAX_ASKS;

async function askRound({ ctx, llm, tree, round, carry, asks }) {
  const system = systemOf({
    tree,
    last: round === MAX_ROUNDS,
    canAsk: canAsk(asks),
  });
  const message = joinText(ctx.message, carry);
  log.say({ task: "PromptSystem", message: `round=${round}\n${system}` });
  log.say({ task: "PromptMessage", message: `round=${round}\n${message}` });
  const raw = String((await llm.ask({ system, message })) ?? "");
  log.say({ task: "ReplyRaw", message: `round=${round}\n${raw}` });
  return parseReply({ text: raw });
}

function onAsk({ ctx, parsed, asks }) {
  if (!canAsk(asks)) return outcomeChat({ content: parsed.text });
  const { question, options } = splitAsk({ text: parsed.text });
  log.say({
    task: "Ask",
    message: `asks=${asks + 1} options=${options.length}`,
  });
  return stash({
    ctx,
    question,
    options,
    step: {
      type: "clarify",
      message: `${ctx.message}\nAgent asked: ${question}`,
      asks: asks + 1,
    },
  });
}

function advance({ ctx, env, parsed, last, asks }) {
  if (parsed.kind === "actions")
    return onActions({ ctx, env, actions: parsed.actions, last });
  if (parsed.kind === "ask") return { outcome: onAsk({ ctx, parsed, asks }) };
  return {
    outcome: outcomeChat({ content: parsed.text || text.emptyReply() }),
  };
}

function onActions({ ctx, env, actions, last }) {
  const reads = actions.filter(isObserve);
  const writes = actions.filter((action) => !isObserve(action));
  if (reads.length === 0) {
    preread({ writes, env });
    return { outcome: commit({ ctx, actions: writes, env }) };
  }
  if (last)
    return { outcome: outcomeChat({ content: text.needMoreReading() }) };
  const results = observe({ items: reads.flatMap(itemsOf), env });
  const note = writes.length > 0 ? text.skippedWrites() : "";
  return { carry: joinText(text.readResults(results), note) };
}

/** @param {{ ctx: object, llm: object, root: string }} args */
async function runFlow({ ctx, llm, root, asks = 0 }) {
  const env = createEnv({ root });
  const tree = buildTree({ root });
  let carry = "";
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const parsed = await askRound({ ctx, llm, tree, round, carry, asks });
    const step = advance({
      ctx,
      env,
      parsed,
      last: round === MAX_ROUNDS,
      asks,
    });
    if (step.outcome) return step.outcome;
    carry = joinText(carry, step.carry);
  }
  return outcomeChat({ content: text.needMoreReading() });
}

module.exports = { runFlow };
