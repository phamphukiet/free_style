const { scanModules } = require("../../../../../shared/common/scan");

const scanCommands = ({ activeModules, modulesDir }) =>
  scanModules({ kind: "command", activeModules, modulesDir });

module.exports = { scanCommands };
