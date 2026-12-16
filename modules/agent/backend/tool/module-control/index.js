// index.js
// Agent for chat: entity "agent" (resolve by name) + handlers (create/update/remove/read).

const { expose } = require("../../../../../shared/tool/module-control");
const { candidate } = require("../../../../../shared/obj/command");
const store = require("../../agent/store");
const { createHandlers } = require("./handlers");

const fieldsOf = (agent) => ({ label: agent.name, id: agent.id });
const toCandidate = (agent) =>
  candidate({ id: agent.id, label: agent.name, type: "agent" });

function exposeAgent() {
  expose({
    module: "agent",
    entities: { agent: { list: () => store.list(), fieldsOf, toCandidate } },
    handlers: createHandlers(),
  });
}

module.exports = { exposeAgent };
