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
/** @typedef {{ entity?: string, query?: string, limit?: number, known?: Candidate[] }} SearchRequest */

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
/** @typedef {{ id: string, label: string, type?: string, entity: string,
 *   options?: { value: any, label: string }[], valueKey?: string }} Candidate */
/** @typedef {{ status: "ok"|"empty"|"unavailable", candidates: Candidate[], missing: string }} Resolved */
const resolved = ({ status, candidates = [], missing = "", choices = [] }) => ({
  status,
  candidates,
  missing,
  choices,
});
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


// The search contract: chat sends it, the module that owns the entity reads it.
const searchRequest = ({
  entity = "",
  query = "",
  limit = 5,
  known = [],
  all = false, // true = list every item, no keyword filter
} = {}) => ({ entity, query, limit, known, all });

// What a module answers: one row per match. `entity` is added by chat, not by the module.
const candidate = ({
  id,
  label,
  type = "",
  options = null,
  valueKey = "value",
  detail = "",
}) => ({
  id,
  label,
  type,
  options,
  valueKey,
  detail,
});

// Safe for logs: keywords only, never the user message or values.
const describeSearch = ({ entity, query, limit }) =>
  `${entity || "any"} "${query}" limit=${limit}`;
const describeCandidates = (list) =>
  `${list.length} [${list.map((c) => c.id).join(",")}]`;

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
  searchRequest,
  candidate,
  describeSearch,
  describeCandidates,
};
