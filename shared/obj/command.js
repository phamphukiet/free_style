// command.js
// Single source of truth for chat-command object shapes (router, filler, resolver, outcome).
// To change a shape, add the field here with a default; consumers read only what they need.

const { chatReply } = require("./chat");

/** @typedef {{ id: string, label: string, value?: any }} AskOption */
/** @typedef {{ kind: "chat", content: string } | { kind: "ask", question: string }
 *   | { kind: "none" } | { kind: "cmd", module: string, feature: string, target: string }} Route */
/** @typedef {{ kind: "args", args: object } | { kind: "ask", question: string }} Fill */
/** @typedef {{ status: "ok"|"empty"|"unavailable", candidates: object[] }} Resolved */
/** @typedef {{ kind: "chat"|"done"|"ask", content?: string, question?: string, options?: AskOption[] }} Outcome */

const askOption = ({ id, label, value = null }) => ({ id, label, value });

// Router (P1)
const routeChat = ({ content }) => ({ kind: "chat", content });
const routeAsk = ({ question }) => ({ kind: "ask", question });
const routeNone = () => ({ kind: "none" });
const routeCommand = ({ module, feature, target = "" }) => ({
  kind: "cmd",
  module,
  feature,
  target,
});

// Filler (P2)
const fillArgs = ({ args }) => ({ kind: "args", args });
const fillAsk = routeAsk;

// Resolver (0 call)
const resolved = ({ status, candidates = [] }) => ({ status, candidates });

// Turn outcome
const outcomeChat = ({ content }) => ({ kind: "chat", content });
const outcomeDone = ({ content }) => ({ kind: "done", content });
const outcomeAsk = ({ question, options = [] }) => ({
  kind: "ask",
  question,
  options,
});

// Buttons never expose option values to the renderer.
const buttons = ({ options = [] }) =>
  options.map(({ id, label }) => ({ id, label }));

const toReply = ({ outcome, tokenUsed }) =>
  chatReply({
    content: outcome.question ?? outcome.content,
    tokenUsed,
    ask: outcome.options?.length ? { options: buttons(outcome) } : null,
  });

// Safe for logs: never includes message text, args values or keys.
const describeRoute = ({ kind, module, feature, target }) =>
  [kind, module, feature, target].filter(Boolean).join(" ");
const describeFill = ({ kind, args = {} }) =>
  `${kind} keys=${Object.keys(args).join(",")}`;
const describeOutcome = ({ kind, content, question }) =>
  `${kind} chars=${String(content ?? question).length}`;

module.exports = {
  askOption,
  routeChat,
  routeAsk,
  routeNone,
  routeCommand,
  fillArgs,
  fillAsk,
  resolved,
  outcomeChat,
  outcomeDone,
  outcomeAsk,
  toReply,
  describeRoute,
  describeFill,
  describeOutcome,
};
