// execute.js
// Steps 4 + 5 for a filled command: guard, then choice | confirm | run.

const { check, choiceOf } = require("../4.guard/check");
const { runIt, failure } = require("./run");
const { stash, askChoice, askOtherwise } = require("./ask");
const { otherwiseOptions } = require("../otherwise");
const text = require("../present");

function rejected({ ctx, def, candidates, reason }) {
  const choices = otherwiseOptions({ def });
  if (choices.length === 0) return failure({ def, message: reason });
  return askOtherwise({ ctx, def, choices, candidates });
}

/** @param {{ ctx: object, llm: object, def: object, args: object, candidates: object[] }} args */
async function execute({ ctx, llm, def, args, candidates, tried = [] }) {
  const bad = check({ def, args, candidates });
  if (bad) return rejected({ ctx, def, candidates, reason: bad });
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
