// index.js
// What settings tells the chat tool (see shared/tool/module-control/index.js):
//   entity "setting" -> chat step 2.resolve finds settings here
//   handler "set"    -> chat step 5.act runs settings.set here
// Settings grow without limit but never enter the chat prompt: only matches do.

const { expose } = require("../../../../../shared/tool/module-control");
const { toCandidate } = require("./candidate");
const { createApply } = require("./apply");

const fieldsOf = ({ def }) => ({
  label: def.label,
  id: def.id,
  group: def.group,
  tags: def.tags,
  aiHint: def.aiHint,
  description: def.description,
});

/** @param {{ engine: object }} args */
function exposeSettings({ engine }) {
  expose({
    module: "settings",
    entities: {
      setting: { list: () => engine.list(), fieldsOf, toCandidate },
    },
    handlers: { set: createApply({ engine }) },
  });
}

module.exports = { exposeSettings };
