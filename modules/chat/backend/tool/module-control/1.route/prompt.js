// prompt.js
// System prompt of call 1: rules + command list.
// Active module first, aliases only for it, args never sent.

const RULES = [
  "You route a user message to an app command. Reply in ONE of these forms:",
  "CHAT:<answer> - ordinary conversation (markdown allowed).",
  "ASK:<question> - you need more information to choose a command (one short line).",
  "NONE - the user wants an action that no listed command can do (one word).",
  '["module","feature","target"] - a listed command fits (one JSON line, English only). target = 1-3 keywords naming WHAT to change (e.g. "theme", "font size"), never the new value.',
  "Never invent commands.",
].join("\n");

function lineOf({ def, hinted }) {
  const aliases =
    hinted && def.aliases.length > 0
      ? ` (aliases: ${def.aliases.join(", ")})`
      : "";
  return `${def.module}.${def.name}  ${def.label}${aliases}`;
}

/** @param {{ commands: object[], tabModule: string, notice?: string }} args */
function systemOf({ commands, tabModule, notice }) {
  const rank = (def) => Number(def.module === tabModule);
  const lines = [...commands]
    .sort((a, b) => rank(b) - rank(a)) // stable: active module first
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

module.exports = { systemOf };
