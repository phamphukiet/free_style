// command.js
// The command the chat bus runs. Lives here (next to coerce/apply) and is
// re-exported from backend/setting/command/set.js, the folder the bus scans.

const { getService } = require("../deps");

const SERVICE = "settings-control";

function run({ setting, value }) {
  const control = getService({ id: SERVICE, needs: ["set"] });
  if (!control) throw new Error("Settings service is not ready");
  return control.set({ id: setting, value });
}

module.exports = {
  set: {
    label: "Change the value of one setting",
    aliases: ["change setting", "đổi cài đặt"],
    runIn: "main",
    args: {
      setting: { type: "string", entity: "setting" },
      value: "string",
    },
    guide: [
      "value: booleans as true or false; numbers as plain digits in the unit of the candidate label.",
    ],
    run,
  },
};
