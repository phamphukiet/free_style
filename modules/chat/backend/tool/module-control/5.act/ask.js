// ask.js
// Stop the turn and ask the user. The stored step lets the next message (or
// button click) continue without another LLM call.

const { askOption, outcomeAsk } = require("../deps");
const { pending } = require("../0.answer/pending");
const text = require("../present");

function stash({ ctx, step, question, options }) {
  pending.put({ sessionId: ctx.sessionId, step });
  return outcomeAsk({ question, options });
}

const askUser = ({ ctx, question }) =>
  stash({ ctx, question, step: { type: "clarify", message: ctx.message } });

function askChoice({ ctx, def, args, candidates, choice }) {
  const options = choice.options.map((o, i) =>
    askOption({ id: `opt:${i}`, label: o.label, value: o.value }),
  );
  return stash({
    ctx,
    question: text.choice(choice),
    options: [...options, text.CANCEL],
    step: { type: "choice", def, args, key: choice.key, candidates, options },
  });
}

module.exports = { stash, askUser, askChoice };
