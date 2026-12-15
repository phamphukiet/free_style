// deps.js
// The ONLY place this tool reaches outside its folder.

const { readState } = require("../../../../../src/main/state");
const { broadcast } = require("../../../../../shared/ipc/broadcast");
const { createLog: createBaseLog } = require("../../../../../shared/log");
const obj = require("../../../../../shared/obj/command");
const { pending } = require("../module-control/0.answer/pending");
const { stash, askUser } = require("../module-control/5.act/ask");

const createLog = ({ filename }) =>
  createBaseLog({ filename, topic: "command" });
const workspaceOf = () => readState().lastFolder ?? null;

module.exports = {
  createLog,
  broadcast,
  pending,
  stash,
  askUser,
  workspaceOf,
  ...obj,
};
