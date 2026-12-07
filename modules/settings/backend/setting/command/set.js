// set.js
// The bus scans this folder. Logic lives in tool/module-control/apply.js.

const { defineCommands } = require("../../../../../shared/command/define");

module.exports = defineCommands({
  module: "settings",
  commands: {
    set: {
      label: "Change any app setting (theme, font size, colors...)",
      aliases: ["change setting", "đổi cài đặt"],
      args: { setting: { type: "string", entity: "setting" }, value: "string" },
      guide: [
        "value: booleans as true or false; numbers as plain digits in the unit of the candidate label.",
      ],
    },
  },
});
