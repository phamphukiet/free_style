// execute.js
// Steps 4 + 5 for a filled command: guard, then choice | confirm | run.

const { check, choiceOf } = require("../4.guard/check");
const { runIt, failure } = require("./run");
const { stash, askChoice } = require("./ask");
const text = require("../present");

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

module.exports = { execute };
