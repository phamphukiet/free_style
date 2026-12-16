// crud.js
const { defineCommands } = require("../../../../../shared/command/define");

const provider = { type: "string", entity: "provider" };
const target = { type: "string", entity: "key", onEmpty: "list" };
const id = "id: the key candidate; never ask the user for it.";

module.exports = defineCommands({
  module: "api",
  about: "API keys of AI providers such as Gemini, ChatGPT,...",

  commands: {
    create: {
      label: "Add an API key",
      // creator: true,
      example: { say: "add a gemini key, key = AIza...", target: "gemini" },
      args: { provider, name: "string", value: "string" },
      guide: [
        "name: a short label YOU choose, e.g. the provider name. Never ask for it.",
        "value: the key text exactly as the user typed it.",
      ],
    },
    update: {
      label: "Rename API keys",
      example: { say: "rename my keys by number", target: "" },
      args: { id: { ...target, many: true, optional: true }, changes: "pairs" },
      guide: [
        "id: every key candidate listed (the keys to consider).",
        'changes: [current key label, new name] pairs, label exactly as listed, e.g. [["gemini · Key A","Gemini 1"]].',
      ],
    },
    remove: {
      label: "Delete an API key (local only)",
      danger: true,
      example: { say: "delete key X", target: "X" },
      args: { id: target },
    },
    read: {
      label: "Show API keys (all, or one by name); values are masked",
      example: { say: "list my keys", target: "" },
      args: { id: { ...target, optional: true } },
    },
  },
});
