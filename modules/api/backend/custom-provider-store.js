// custom-provider-store.js
// Persists custom/external provider metadata and registers them at startup or on save.

const { registry } = require("../../../shared/storage");
const { hasCapability } = require("../../../shared/core/capability-registry.js");
const { registerProvider } = require("./provider-factory.js");
const { createClientForProvider } = require("./custom-provider-client.js");

let storage = null;
const db = () =>
  (storage ??= registry.open({
    namespace: "custom-providers",
    scopes: ["global"],
  }));

function listCustomProviders() {
  const entries = db().entries();
  return Object.values(entries).filter((p) => p && p.id);
}

function saveCustomProvider(provider) {
  if (!provider || !provider.id) {
    throw new Error("Invalid custom provider metadata");
  }
  const normalized = {
    id: provider.id,
    name: provider.name || provider.id,
    abbr: provider.abbr || provider.id.slice(0, 2).toUpperCase(),
    group: provider.group || "Custom AI",
    color: provider.color || "#6366f1",
    textColor: provider.textColor || "#fff",
    desc: provider.desc || `Custom provider (${provider.baseUrl || ""})`,
    tags: provider.tags || ["custom", "chat"],
    baseUrl: provider.baseUrl || "",
    apiType: provider.apiType || "openai-compatible",
  };
  db().setMany({ entries: { [normalized.id]: normalized } });
  registerCustomProvider(normalized);
  return normalized;
}

function registerCustomProvider(provider) {
  if (!provider?.id || hasCapability({ kind: "provider", id: provider.id })) {
    return;
  }
  const client = createClientForProvider(provider);
  registerProvider({
    id: provider.id,
    aliases: [provider.name?.toLowerCase()].filter(Boolean),
    client,
    validate: async (apiKey) => {
      const models = await client.listModels({ apiKey }).catch(() => []);
      if (Array.isArray(models) && models.length > 0) {
        return { success: true };
      }
      return { success: false, message: "Key can't be used." };
    },
  });
}

function registerAllCustomProviders() {
  for (const provider of listCustomProviders()) {
    try {
      registerCustomProvider(provider);
    } catch (e) {
      console.error(`[api/backend] Custom provider "${provider.id}" register failed:`, e);
    }
  }
}

module.exports = {
  listCustomProviders,
  saveCustomProvider,
  registerCustomProvider,
  registerAllCustomProviders,
};
