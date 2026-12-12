// rescue-ask.js
// Buttons used by rescue: pick the extension, or pick the action.

const { askOption } = require("../deps");
const { stash } = require("../5.act/ask");
const text = require("../present");

const optionsOf = (items) =>
  items.map(([label, value], i) => askOption({ id: `opt:${i}`, label, value }));

/** Several extensions look related: user picks one. */
function askEntity({ ctx, pool, hits }) {
  const options = optionsOf(hits.map((h) => [h.label, h]));
  return stash({
    ctx,
    question: text.which(),
    options: [...options, text.CANCEL],
    step: { type: "rescue", pool, message: ctx.message, options },
  });
}

/** One extension, action unclear: user picks the command. */
function askEntity({ ctx, pool, hits }) {
  const options = optionsOf(hits.map((h) => [h.label, h]));
  return stash({
    ctx,
    question: text.which(),
    options: [...options, ...text.CREATE_OPTIONS],
    step: { type: "rescue", pool, message: ctx.message, options },
  });
}

module.exports = { askEntity, askAction };
