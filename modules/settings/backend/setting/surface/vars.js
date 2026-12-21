const dark = require("../appearance/palettes/theme/dark");

module.exports = {
  vars: Object.fromEntries(
    Object.keys(dark.vars).map((name) => [name, { type: "string" }]),
  ),
};
