// apply.js
// Step 5: write one setting through the engine (validate + save + broadcast effects).

const { createLog } = require("../deps");
const { coerce } = require("./coerce");

const log = createLog({ filename: __filename });

function typed({ def, id, value }) {
  try {
    return coerce({ def, value });
  } catch (error) {
    throw new Error(`${id}: ${error.message}`);
  }
}

/** @param {{ engine: object }} args */
function createApply({ engine }) {
  return function apply({ id, value }) {
    const def = engine.getDefinition({ id });
    if (!def) throw new Error(`Setting "${id}" does not exist`);
    const next = engine.set({ id, value: typed({ def, id, value }) });
    log.say({ task: "Apply", message: id });
    return { id, value: next };
  };
}

module.exports = { createApply };
