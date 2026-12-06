// flow.js
// READ THIS FIRST. What the chat tool (chat/backend/tool/module-control) asks of
// settings. Folder numbers match the chat steps they serve.
//
//   2.resolve  chat: service "settings".search(request)       -> Candidate[]
//              normalize keywords -> score every setting -> keep best coverage -> top N
//   5.act      chat: bus.run settings.set { setting, value }
//              command -> service "settings-control".set
//              -> coerce string to the definition type -> engine.set (validates again)
//
// Settings grow without limit but never enter the chat prompt: only the
// candidates found here do.

const { createSearch } = require("./2.resolve/search");
const { createApply } = require("./5.act/apply");

/** @param {{ engine: object }} args */
function createModuleControl({ engine }) {
  return {
    search: createSearch({ engine }),
    set: createApply({ engine }),
  };
}

module.exports = { createModuleControl };
