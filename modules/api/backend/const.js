const CHANNEL = {
  createKey: (id) => `api:create-key:${id}`,
  validateKey: (id) => `api:validate-key:${id}`,
  listModels: (id) => `api:list-models:${id}`,
  fileLimit: (id) => `api:file-limit:${id}`,
  detectKey: "api:detect-key",
  listCustomProviders: "api:list-custom-providers",
  saveCustomProvider: "api:save-custom-provider",
};

module.exports = { CHANNEL };
