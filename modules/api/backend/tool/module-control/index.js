// index.js
// API for chat: entities "key" and "provider" (resolve by name) + handlers.

const { expose } = require("../../../../../shared/tool/module-control");
const { candidate } = require("../../../../../shared/obj/command");
const {
  listCapabilities,
} = require("../../../../../shared/core/capability-registry.js");
const keysStore = require("../../../../../src/main/ipc/credentials/keys");
const { labelOf, refOf } = require("./key-ref");
const { createHandlers } = require("./handlers");

const keyEntity = {
  list: () => keysStore.listKeys(),
  fieldsOf: (k) => ({ label: labelOf(k), id: refOf(k), group: k.providerId }),
  toCandidate: (k) =>
    candidate({ id: refOf(k), label: labelOf(k), type: "key" }),
};

const providerEntity = {
  list: () => listCapabilities({ kind: "provider" }),
  fieldsOf: (p) => ({ label: p.id, id: p.id, tags: p.aliases }),
  toCandidate: (p) => candidate({ id: p.id, label: p.id, type: "provider" }),
};

function exposeApi() {
  expose({
    module: "api",
    entities: { key: keyEntity, provider: providerEntity },
    handlers: createHandlers(),
  });
}

module.exports = { exposeApi };
