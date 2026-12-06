// log.js
// Every module-control log shares one topic: VIBE_LOG=commandTrace shows chat + modules.

const { createLog: createBaseLog } = require("../../log");

const createLog = ({ filename }) =>
  createBaseLog({ filename, topic: "command" });

module.exports = { createLog };
