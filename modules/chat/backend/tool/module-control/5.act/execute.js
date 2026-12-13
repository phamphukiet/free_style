// execute.js
// Steps 4 + 5 for a filled command: guard, then choice | confirm | run.

const { check, choiceOf } = require("../4.guard/check");
const { runIt, failure } = require("./run");
const { stash, askChoice, askOtherwise } = require("./ask");
const { otherwiseRoute } = require("../otherwise");
const text = require("../present");

async function rejected({ ctx, llm, def, candidates, reason, tried }) {
  const next = await otherwiseRoute({ ctx, llm, def, reason, tried });
  if (!next) return failure({ def, message: reason });
  return askOtherwise({
    ctx,
    def: next,
    candidates,
    tried: [...tried, def.name],
  });
}

/** @param {{ ctx: object, llm: object, def: object, args: object, candidates: object[] }} args */
async function execute({ ctx, llm, def, args, candidates, tried = [] }) {
  const bad = check({ def, args, candidates });
  if (bad) return rejected({ ctx, llm, def, candidates, reason: bad, tried });
  const choice = choiceOf({ def, args, candidates });
  if (choice) return askChoice({ ctx, llm, def, args, candidates, choice });
  if (!def.danger) return runIt({ def, args });
  return stash({
    ctx,
    question: text.confirm({ def, args }),
    options: text.YES_NO,
    step: { type: "confirm", def, args },
  });
}

module.exports = { execute };
