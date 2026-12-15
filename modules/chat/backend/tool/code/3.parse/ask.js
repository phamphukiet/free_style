// ask.js
// "ASK" body -> question + suggested answers ("- option" lines, best first).

const { askOption } = require("../deps");

const OPTION = /^\s*[-*]\s+(.+?)\s*$/;
const MAX_OPTIONS = 5;

/** @param {{ text: string }} args */
function splitAsk({ text }) {
  const lines = String(text ?? "").split(/\r?\n/);
  const options = lines
    .map((line) => OPTION.exec(line)?.[1])
    .filter(Boolean)
    .slice(0, MAX_OPTIONS)
    .map((label, i) => askOption({ id: `opt-${i + 1}`, label }));
  const question = lines
    .filter((line) => !OPTION.test(line))
    .join(" ")
    .trim();
  return { question: question || "Please clarify.", options };
}

module.exports = { splitAsk };
