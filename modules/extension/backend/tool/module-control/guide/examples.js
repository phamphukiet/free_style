// examples.js
// One example per idea. Keep each short: the agent copies the shape.

const { CLOSING_KEY } = require("../../../domain/app-events");

const lines = (rows) => rows.join("\n");

// Setting with fixed options. The code reads settings.<key>.
const AUTO_SAVE = lines([
  "module.exports = {",
  '  name: "Auto save",',
  "  settings: {",
  '    minutes: { label: "Save every", default: 1, options: [1, 5, 10], unit: "min" },',
  "  },",
  "  run({ settings, commands }) {",
  "    setInterval(() => commands.editor.saveAll(), settings.minutes * 60000);",
  "  },",
  "};",
]);

// Event handler, no run() and no settings.
const SAVE_ON_CLOSE = lines([
  "module.exports = {",
  '  name: "Save on close",',
  "  events: {",
  `    "${CLOSING_KEY}": (detail, { commands }) => commands.editor.saveAll(),`,
  "  },",
  "};",
]);

module.exports = { AUTO_SAVE, SAVE_ON_CLOSE};
