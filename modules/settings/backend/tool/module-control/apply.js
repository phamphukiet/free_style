// apply.js
// settings.set handler: coerce the string to the definition type, then engine.set
// (validates again, saves, broadcasts effects).

const { coerce } = require("../../../../../shared/command/coerce");
const { createLog } = require("../../../../../shared/tool/module-control/log");

const log = createLog({ filename: __filename });

function typed({ def, setting, value }) {
  try {
    return coerce({ type: def.type, options: def.options, value });
  } catch (error) {
    throw new Error(`${setting}: ${error.message}`);
  }
}

/** @param {{ engine: object }} args */
function createApply({ engine }) {
  return function apply({ setting, value }) {
    const def = engine.getDefinition({ id: setting });
    if (!def) throw new Error(`Setting "${setting}" does not exist`);
    const next = engine.set({
      id: setting,
      value: typed({ def, setting, value }),
    });
    log.say({ task: "Apply", message: setting });
    return { id: setting, value: next };
  };
}

module.exports = { createApply };
