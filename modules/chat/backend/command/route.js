// route.js
// P1: ONE call that picks CHAT | ASK | NONE | [module, feature, target].
// Only name + label are sent (aliases only for the active module), never args.

const { createLog } = require("../../../../shared/log");
const {
  routeChat,
  routeAsk,
  routeNone,
  routeCommand,
  describeRoute,
} = require("../../../../shared/obj/command");

const log = createLog({ filename: __filename, topic: "command" });

const RULES = [
  "You route a user message to an app command. Reply in ONE of these forms:",
  "CHAT:<answer> - ordinary conversation or a question. Write the full answer after CHAT: (markdown allowed).",
  "ASK:<question> - you need more information to choose a command (one short line).",
  "NONE - the user wants an action that no listed command can do (one word).",
  '["module","feature","target"] - a listed command fits (one JSON line).',
  'target = 1-3 English keywords naming the object to act on (translate if needed), or "" if none.',
  "Never put values in target. Never invent commands.",
].join("\n");

const PREFIX = /^(CHAT|ASK):\s*([\s\S]*)$/i;
const MAKERS = {
  CHAT: (body) => routeChat({ content: body }),
  ASK: (body) => routeAsk({ question: body }),
};

function lineOf({ def, hinted }) {
  const aliases =
    hinted && def.aliases.length > 0
      ? ` (aliases: ${def.aliases.join(", ")})`
      : "";
  return `${def.module}.${def.name}  ${def.label}${aliases}`;
}

function systemOf({ commands, tabModule, notice }) {
  const rank = (def) => Number(def.module === tabModule);
  const lines = [...commands]
    .sort((a, b) => rank(b) - rank(a)) // active module first (stable sort)
    .map((def) => lineOf({ def, hinted: def.module === tabModule }));
  return [
    RULES,
    `Active module: ${tabModule || "none"}`,
    "Commands:",
    ...lines,
    notice,
  ]
    .filter(Boolean)
    .join("\n");
}

const unfence = (text) =>
  text.replace(/^```[\w-]*\s*/, "").replace(/\s*```$/, "");

function parseList(text) {
  try {
    const list = JSON.parse(text);
    const ok =
      Array.isArray(list) &&
      list.length >= 2 &&
      list.every((x) => typeof x === "string");
    return ok
      ? routeCommand({
          module: list[0],
          feature: list[1],
          target: list[2] ?? "",
        })
      : null;
  } catch {
    return null;
  }
}

// Anything unparseable is treated as a plain answer, never as an error.
function parseReply(raw) {
  const text = String(raw ?? "").trim();
  if (/^NONE\b/i.test(text)) return routeNone();
  const prefixed = PREFIX.exec(text);
  if (prefixed) return MAKERS[prefixed[1].toUpperCase()](prefixed[2].trim());
  return parseList(unfence(text)) ?? routeChat({ content: text });
}

/** @param {{ ctx: object, llm: object, commands: object[], notice?: string }} args */
async function route({ ctx, llm, commands, notice = "" }) {
  const system = systemOf({ commands, tabModule: ctx.module, notice });
  const result = parseReply(await llm.ask({ system, message: ctx.message }));
  log.say({ task: "Route", message: describeRoute(result) });
  return result;
}

module.exports = { route, parseReply };
