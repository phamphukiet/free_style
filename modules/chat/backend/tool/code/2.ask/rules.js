// rules.js
// Fixed rules of the prompt. Op descriptions are NOT here: they come from ops/table.js.

const BASE = [
  "Code goes in a fenced block right after its header, never in JSON.",
  "Use a fence longer than any backtick run inside the content (4 backticks for markdown files).",
  "Paths: relative to the project root, forward slashes, quoted when they contain spaces.",
  "Read a file before you update it. If you read and write in one reply, the writes are ignored.",
  "Never invent paths for @read: use the tree.",
  "Text outside headers and fences is ignored.",
  "Every @ header must start at the beginning of its own line. Never put text before it on the same line, and never wrap the reply in tags like <answer>.",
  "The first tree line './' is the project root itself. Never start a path with the root folder name.",
];

const ASK_RULES = [
  "Prefer acting with sensible defaults (infer language and style from the tree) over asking.",
  "Use ASK only when a wrong guess would misplace or destroy work. First line: the question. Then 2-4 lines starting with '- ' as suggested answers, best first.",
];
const NO_ASK = [
  "Never ask the user questions, not with ASK and not inside CHAT.",
  "The user is not a programmer: a short request like 'create a login file' means act now.",
  "Infer language and style from the project tree; if nothing fits, use plain HTML/CSS/JS in a single file named after the request.",
  "State the choices you made in one short line outside the headers (it is ignored by the parser, so also keep the result simple).",
].join(" ");
const LAST = "This is the last round: write or answer only, do not read.";

const PATCH = [
  "@patch blocks come in 3 kinds, chosen by the keyword after '<<<':",
  "REPLACE: the anchor lines are replaced by the text below '===' (empty text deletes the anchor).",
  "AFTER: the anchor stays, the text below '===' is inserted right after it.",
  "BEFORE: the anchor stays, the text below '===' is inserted right before it.",
  "Empty anchor: AFTER = end of file, BEFORE = start of file. REPLACE needs a non-empty anchor.",
  "To ADD code, use AFTER or BEFORE (do not repeat the anchor). To CHANGE code, use REPLACE.",
  "One @patch may hold several blocks of mixed kinds, applied top to bottom. Close each block with '>>>'.",
];

const rulesOf = ({ last, canAsk = true }) => [
  ...BASE,
  ...PATCH,
  ...(canAsk ? ASK_RULES : [NO_ASK]),
  ...(last ? [LAST] : []),
];

module.exports = { rulesOf };
