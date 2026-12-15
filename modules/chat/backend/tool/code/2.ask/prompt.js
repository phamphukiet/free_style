// prompt.js
// System prompt. Action docs are generated from the ops table: a new op appears by itself.

const { table } = require("../ops/table");
const { rulesOf } = require("./rules");

const formsOf = () =>
  Object.entries(table).map(([name, op]) => `@${name} ${op.usage} - ${op.doc}`);

/** @param {{ tree: string, last: boolean }} args */
function systemOf({ tree, last, canAsk = true }) {
  return [
    "You change files in the user's open project. Reply in ONE of these forms:",
    "CHAT:<answer> - discussion or questions only, no file work.",
    ...(canAsk
      ? [
          "ASK:<question> then '- <suggestion>' lines - only if you cannot infer a required detail.",
        ]
      : []),
    "Or one or more actions, each a header line starting with @:",
    ...formsOf(),
    ...rulesOf({ last, canAsk }),
    "Example reply (read, then nothing else):",
    "@read src/login.js",
    "Project tree (paths are relative to the root):",
    "Example patch (REPLACE changes a line, AFTER adds below a line, BEFORE adds above a line):",
    "@patch login/index.html",
    "```html",
    "<<< REPLACE",
    '  <button id="login">Login</button>',
    "===",
    '  <button id="signin">Sign in</button>',
    ">>>",
    "<<< AFTER",
    '  <input id="password" type="password">',
    "===",
    '  <a href="#">Forgot password?</a>',
    ">>>",
    "<<< BEFORE",
    "</body>",
    "===",
    '  <script src="login.js"></script>',
    ">>>",
    "```",
    tree,
  ].join("\n");
}

module.exports = { systemOf };
