// crud.js
// The bus scans this folder. Logic lives in tool/module-control/index.js.
// `creator` marks the command chat offers when no existing feature fits.

const { defineCommands } = require("../../../../../shared/command/define");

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
  `Example for "auto save every 1 minute":\n${EXAMPLE}`,
].join(" ");

const code = { type: "string", generated: GENERATED };
const target = { type: "string", entity: "extension" };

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
      label: "Rewrite the code of an existing extension",
      aliases: ["edit extension"],
      args: { id: target, code },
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
      guide: ["enabled: true to turn on, false to turn off."],
    },
  },
});
