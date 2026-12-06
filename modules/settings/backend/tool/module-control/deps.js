// deps.js
// The ONLY place this tool reaches outside its folder.

const {
  getService,
} = require("../../../../../shared/core/capability-registry.js");
const { createLog: createBaseLog } = require("../../../../../shared/log");
const obj = require("../../../../../shared/obj/command");

// Same topic as the chat side: VIBE_LOG=commandTrace shows the whole chat -> settings flow.
const createLog = ({ filename }) =>
  createBaseLog({ filename, topic: "command" });

module.exports = { getService, createLog, ...obj };
