// handlers.js
// API key actions chat can run. Delete is local only: the provider's key is never touched.

const {
  getCapability,
} = require("../../../../../shared/core/capability-registry.js");
const keysStore = require("../../../../../src/main/ipc/credentials/keys");
const { labelOf, refOf, parseRef, same } = require("./key-ref");

async function validate({ provider, value }) {
  const client = getCapability({ kind: "provider", id: provider })?.client;
  if (!client) throw new Error(`Unknown provider "${provider}"`);
  if (!client.listModels) return;
  const models = await client.listModels({ apiKey: value }).catch(() => []);
  if (!Array.isArray(models) || models.length === 0)
    throw new Error("Key rejected by the provider");
}

function findKey({ keys, name }) {
  const hit = keys.find((k) => same(labelOf(k), name) || same(k.name, name));
  if (!hit) throw new Error(`No key named "${name}"`);
  return hit;
}

const byRef = (keys, ref) => {
  const hit = keys.find((k) => refOf(k) === ref);
  if (!hit) throw new Error("Key not found");
  return hit;
};

const line = async (k) => `${labelOf(k)} · ${await keysStore.maskedValue(k)}`;

function createHandlers() {
  return {
    async create({ provider, name, value }) {
      await validate({ provider, value });
      keysStore.addKey({ providerId: provider, name, value });
      return `Added key "${name}" to ${provider}`;
    },
    update({ changes }) {
      const keys = keysStore.listKeys();
      const plan = changes.map(([from, to]) => ({
        key: findKey({ keys, name: from }),
        name: String(to),
      }));
      plan.forEach(({ key, name }) => keysStore.renameKey({ ...key, name }));
      return plan
        .map(({ key, name }) => `${labelOf(key)} → ${name}`)
        .join("\n");
    },
    remove({ id }) {
      const key = byRef(keysStore.listKeys(), id);
      keysStore.removeKey(parseRef(id));
      return `Removed key "${labelOf(key)}" from the app. The provider's key still exists.`;
    },
    async read({ id }) {
      const keys = keysStore.listKeys();
      const rows = id ? [byRef(keys, id)] : keys;
      const lines = await Promise.all(rows.map(line));
      return lines.join("\n") || "No keys.";
    },
  };
}

module.exports = { createHandlers };
