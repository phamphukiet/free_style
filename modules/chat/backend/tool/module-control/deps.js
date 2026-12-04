// deps.js
// The ONLY place this tool reaches outside its folder. Step files import from
// here, so moving the tool never touches the steps.

const { getBus } = require("../../../../../shared/command");
const args = require("../../../../../shared/command/args");
const { getService } = require("../../../../../shared/core/capability-registry");
const { createLog: createBaseLog } = require("../../../../../shared/log");
const obj = require("../../../../../shared/obj/command");

// All logs of this tool share one topic: VIBE_LOG=commandTrace shows only them.
const createLog = ({ filename }) =>
  createBaseLog({ filename, topic: "command" });

module.exports = { getBus, getService, createLog, ...args, ...obj };