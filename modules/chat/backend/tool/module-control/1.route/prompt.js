// prompt.js
// System prompt of call 1: rules + command list.
// Active module first, aliases only for it, args never sent.
const { entitiesOf } = require("../4.guard/lookup");

const RULES = [
  "You route a user message to an app command. Reply in ONE of these forms:",
  "CHAT:<answer> - ordinary conversation (markdown allowed).",
  "ASK:<question> - you need more information to choose a command (one short line).",
  "NONE - the user wants an action that no listed command can do (one word).",
  '["module","feature","target"] - a listed command fits (one JSON line, English only). target = 1-3 keywords naming WHAT to change (e.g. "theme", "font size"), never the new value.',
  "A command with [target: X] acts on things of kind X only. Delete/edit/turn on/off + a named extension -> the command with [target: extension]. settings.set only changes the value of an app setting.",
  "Never invent commands.",
].join("\n");

function lineOf({ def }) {
  const aliases =
    def.aliases.length > 0 ? ` (aliases: ${def.aliases.join(", ")})` : "";
  const kinds = entitiesOf({ def }).map((e) => e.entity);
  const targets = kinds.length > 0 ? ` [target: ${kinds.join(", ")}]` : "";
  return `${def.module}.${def.name}  ${def.label}${aliases}${targets}`;
}

/** @param {{ commands: object[], tabModule: string, notice?: string }} args */
function systemOf({ commands, tabModule, notice }) {
  const rank = (def) => Number(def.module === tabModule);
  const lines = [...commands]
    .sort((a, b) => rank(b) - rank(a)) // stable: active module first
    .map((def) => lineOf({ def }));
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
