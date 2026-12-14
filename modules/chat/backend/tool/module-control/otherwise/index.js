// index.js
// Args rejected: other commands of the SAME module that generate content
// (args with `generated`) are offered to the user as buttons. 0 LLM calls.
// Knows no module or action names. Danger commands are never offered.

const { getBus, generatedKeys } = require("../deps");

/** @param {{ def: object }} args @returns {object[]} */
const otherwiseOptions = ({ def }) =>
  getBus()
    .list()
    .filter(
      (c) =>
        c.module === def.module &&
        c.name !== def.name &&
        !c.danger &&
        generatedKeys({ schema: c.args }).length > 0,
    );

module.exports = { otherwiseOptions };
