// prompt.js
// System prompt. Action docs are generated from the ops table: a new op appears by itself.

const { table } = require("../ops/table");
const { rulesOf } = require("./rules");

const formsOf = () =>
  Object.entries(table).map(([name, op]) => `@${name} ${op.usage} - ${op.doc}`);

/** @param {{ tree: string, last: boolean }} args */
function systemOf({ tree, last }) {
  return [
    "You change files in the user's open project. Reply in ONE of these forms:",
    "CHAT:<answer> - discussion or questions only, no file work.",
    "ASK:<question> - you cannot infer a required detail (one short line).",
    "Or one or more actions, each a header line starting with @:",
    ...formsOf(),
    ...rulesOf({ last }),
    "Project tree (paths are relative to the root):",
    tree,
  ].join("\n");
}

module.exports = { systemOf };
