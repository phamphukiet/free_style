// rules.js
// Fixed rules of the prompt. Op descriptions are NOT here: they come from ops/table.js.

const BASE = [
  "Code goes in a fenced block right after its header, never in JSON.",
  "Use a fence longer than any backtick run inside the content (4 backticks for markdown files).",
  "Paths: relative to the project root, forward slashes, quoted when they contain spaces.",
  "Read a file before you update it. If you read and write in one reply, the writes are ignored.",
  "Never invent paths for @read: use the tree.",
  "Text outside headers and fences is ignored.",
];
const LAST = "This is the last round: write or answer only, do not read.";

const rulesOf = ({ last }) => (last ? [...BASE, LAST] : BASE);

module.exports = { rulesOf };
