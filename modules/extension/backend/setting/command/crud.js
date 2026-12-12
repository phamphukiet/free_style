// crud.js
// The bus scans this folder. Logic lives in tool/module-control/index.js.
// `creator` marks the command chat offers when no existing feature fits.

const { defineCommands } = require("../../../../../shared/command/define");
const { CLOSING_KEY } = require("../../domain/app-events");

const CLOSE_EXAMPLE = [
  "module.exports = {",
  '  name: "Save on close",',
  "  events: {",
  `    "${CLOSING_KEY}": (detail, { commands }) => commands.editor.saveAll(),`,
  "  },",
  "};",
].join("\n");

const EXAMPLE = [
  "module.exports = {",
  '  name: "Auto save",',
  "  settings: {",
  '    minutes: { label: "Save every", default: 1, options: [1, 5, 10], unit: "min" },',
  "  },",
  "  run({ settings, commands }) {",
  "    setInterval(() => commands.editor.saveAll(), settings.minutes * 60000);",
  "  },",
  "};",
].join("\n");

const GENERATED = [
  "complete JavaScript source of the extension (CommonJS, no require/process/fs).",
  "Shape: module.exports = { name, settings, run({ settings, commands }) }.",
  "settings: { key: { label, default, options?, unit? } }; default must be one of options.",
  "A duration the user states becomes the DEFAULT; keep its unit in the key (minutes, seconds) and convert to ms inside run().",
  "Do not add an enabled setting: the extension switch already turns it on and off.",
  "Save open files with commands.editor.saveAll().",
  `Optional events: { "module.name": (detail, { settings, commands }) => ... }. Event "${CLOSING_KEY}" fires when the app is closing; the app waits about 1 second, so do only quick work such as commands.editor.saveAll().`,
  'Use that event for "when the app closes / quits / is turned off". Such an extension has no run() and no settings.',
  `Example for "save files when the app closes":\n${CLOSE_EXAMPLE}`,
  `Example for "auto save every 1 minute":\n${EXAMPLE}`,
].join(" ");

const code = { type: "string", generated: GENERATED };
const target = { type: "string", entity: "extension", onEmpty: "list" };

module.exports = defineCommands({
  module: "extension",
  commands: {
    create: {
      label: "Create a new extension for something no existing feature does",
      aliases: ["new extension"],
      creator: true,
      args: { name: "string", code },
      guide: [
        "name: a short title YOU choose from the request (e.g. Auto save). Never ask the user for it.",
      ],
    },
    update: {
      label:
        "Change what an existing extension does (its behavior, interval, timing or code)",
      aliases: ["edit extension"],
      args: { id: target, code },
      guide: [
        "id: the extension candidate; never ask the user for it.",
        "code: the COMPLETE updated source, in ONE fenced ```js block placed AFTER the JSON array. Start from the current content shown above, change only what the user asked, keep everything else.",
        "Reply format: the JSON array on the first line, then the ```js block. Never omit the block.",
      ],
    },
    remove: {
      label: "Delete an extension",
      aliases: ["delete extension"],
      danger: true,
      args: { id: target },
    },
    enable: {
      label: "Turn an extension on or off",
      aliases: ["switch extension", "turn extension on", "turn extension off"],
      args: { id: target, enabled: "boolean" },
      guide: ["enabled: true = turn ON, false = turn OFF"],
    },
  },
});
