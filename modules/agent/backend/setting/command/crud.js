// crud.js
const { defineCommands } = require("../../../../../shared/command/define");

const target = { type: "string", entity: "agent", onEmpty: "list" };
const id = "id: the agent candidate; never ask the user for it.";

module.exports = defineCommands({
  module: "agent",
  commands: {
    create: {
      label: "Create an agent",
      // creator: true,
      example: {
        say: "create an agent that writes tests",
        target: "test-writer",
      },
      args: { name: "string", key: { type: "string", optional: true } },
      guide: [
        "name: a short title YOU choose from the request. Never ask the user for it.",
        "key: a key name ONLY if the user named one; otherwise omit it.",
      ],
    },
    update: {
      label: "Change an agent's name or API key",
      example: { say: "make dev use another key", target: "dev" },
      args: { id: target, changes: "pairs" },
      guide: [
        id,
        'changes: [field, value] pairs. Fields: "name", "key". key value = a key name, or "random" for a different random key, e.g. [["key","random"]].',
      ],
    },
    remove: {
      label: "Delete an agent",
      danger: true,
      example: { say: "delete the test agent", target: "test" },
      args: { id: target },
    },
    read: {
      label: "Show agents (all, or one by name)",
      example: { say: "list my agents", target: "" },
      args: { id: { ...target, optional: true } },
    },
  },
});
