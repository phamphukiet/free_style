// index.js
const {
  registerCapability,
} = require("../../../shared/core/capability-registry.js");
const { agentService } = require("./agent/service.js");

function register() {
  try {
    require("./agent/ipc").registerAgentIpc();
  } catch (e) {
    console.error("Failed to load agent-core backend", e);
  }
  registerCapability({ id: "agents", kind: "service", api: agentService });
}

module.exports = { register };
