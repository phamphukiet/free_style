// index.js
const {
  registerCapability,
} = require("../../../shared/core/capability-registry.js");
const { agentService } = require("./agent/service.js");
const { exposeAgent } = require("./tool/module-control");

function register() {
  try {
    require("./agent/ipc").registerAgentIpc();
  } catch (e) {
    console.error("Failed to load agent-core backend", e);
  }
  registerCapability({ id: "agents", kind: "service", api: agentService });
  exposeAgent();
}

module.exports = { register };
