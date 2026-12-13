// crud.js
// The bus scans this folder. Logic lives in tool/module-control/index.js.
// `fallback` = reached only when no built-in module fits. `creator` = the create command.

const { defineCommands } = require("../../../../../shared/command/define");
const { guideText } = require("../../tool/module-control/guide/code");

const code = {
  type: "string",
  get generated() {
    return guideText();
  },
};
const target = { type: "string", entity: "extension", onEmpty: "list" };
const id = "id: the extension candidate; never ask the user for it.";

module.exports = defineCommands({
  module: "extension",
  commands: {
    create: {
      label: "Create a new extension",
      creator: true,
      fallback: true,
      example: {
        say: "add a theme color picker",
        target: "theme-color-picker",
      },
      args: { name: "string", code },
      guide: [
        "name: a short title YOU choose from the request. Never ask the user for it.",
      ],
    },
    update: {
      label:
        "Change the CODE of an extension; only when no declared parameter fits the request",
      fallback: true,
      example: {
        say: "make auto save also save on close",
        target: "auto-save",
      },
      args: { id: target, code },
      guide: [
        id,
        "code: the COMPLETE updated source in ONE ```js block AFTER the JSON array. Start from the current content above, change only what was asked.",
        "Reply: the JSON array on the first line, then the ```js block. Never omit the block.",
      ],
    },
    set: {
      label:
        "Change parameters an extension declares (interval, minutes, switches, colors); prefer this over update",
      fallback: true,
      example: { say: "change auto save to 5 minutes", target: "auto-save" },
      args: { id: target, changes: "pairs" },
      guide: [
        id,
        'changes: JSON array of [key, value] pairs, e.g. [["minutes", 5]]. Keys exactly as declared under settings in the current code above.',
        "If the code declares no setting that fits the request, use null.",
      ],
    },
    enable: {
      label: "Turn an extension on or off",
      fallback: true,
      example: { say: "turn off auto save", target: "auto-save" },
      args: { id: target, enabled: "boolean" },
      guide: ["enabled: true = turn ON, false = turn OFF"],
    },
    remove: {
      label: "Delete an extension",
      fallback: true,
      danger: true,
      example: { say: "delete the auto save feature", target: "auto-save" },
      args: { id: target },
    },
  },
});
