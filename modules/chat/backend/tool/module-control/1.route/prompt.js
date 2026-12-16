// prompt.js
// System prompt of call 1. Module lines and examples come from the command list,
// so a new module appears without editing this file.

const { ACTIONS } = require("../deps");

const RULES = [
  "Reply in ONE of these forms:",
  "CHAT: followed by your answer - only for questions or small talk. Never use it when the user asks to add, create, build or change a feature or behavior.",
  "ASK: followed by one short question - you need more information.",
  "NONE - the user wants a feature or behavior and no listed module can do it (e.g. 'auto save when the app closes').",
  '["module","action","target"] - a listed module fits (one JSON line).',
  `action is one of: ${ACTIONS.join(", ")}.`,
  'target is the feature the user names, 1-3 keywords (e.g. "theme", "font size"), never the new value.',
  "Never invent modules or actions.",
].join("\n");

function moduleLines({ commands }) {
  const byModule = new Map();
  commands.forEach((def) => {
    const row = byModule.get(def.module) ?? { names: [], about: def.about };
    byModule.set(def.module, { ...row, names: [...row.names, def.name] });
  });
  return [...byModule].map(
    ([module, { names, about }]) =>
      `${module}${about ? ` (${about})` : ""}: ${names.join(" ")}`,
  );
}

const exampleLines = ({ commands }) =>
  commands
    .filter((def) => def.example)
    .map(
      (def) =>
        `"${def.example.say}" -> ${JSON.stringify([def.module, def.name, def.example.target])}`,
    );

/** @param {{ commands: object[], tabModule: string, notice?: string }} args */
function systemOf({ commands, tabModule, notice }) {
  const rank = (def) => Number(def.module === tabModule);
  const sorted = [...commands].sort((a, b) => rank(b) - rank(a)); // active module first
  return [
    RULES,
    "Modules:",
    ...moduleLines({ commands: sorted }),
    notice,
    "Examples: 'Change theme to dark' -> ['settings','set','theme']",
  ]
    .filter(Boolean)
    .join("\n");
}

module.exports = { systemOf, exampleLines };
