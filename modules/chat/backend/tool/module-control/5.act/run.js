// run.js
// Run one command through the bus and turn the result into an outcome.

const { getBus, createLog, outcomeDone } = require("../deps");
const text = require("../present");

const log = createLog({ filename: __filename });
const nameOf = (def) => `${def.module}.${def.name}`;

const failure = ({ def, message }) =>
  outcomeDone({ content: text.failed({ def, message }) });

/** @param {{ def: object, args: object, format?: Function }} args */
async function runIt({ def, args, format = text.done }) {
  try {
    const result = await getBus().run({
      module: def.module,
      name: def.name,
      args,
    });
    log.say({ task: "Run", message: nameOf(def) });
    return outcomeDone({ content: format({ def, args, result }) });
  } catch (error) {
    log.say({ task: "Fail", message: `${nameOf(def)}: ${error.message}` });
    return failure({ def, message: error.message });
  }
}

module.exports = { runIt, failure };
