const { shorthands } = require("../manifest/targets");

function createSettingsService({ engine }) {
  return {
    get({ id, fallback } = {}) {
      try {
        return engine.inspect({ id }).value;
      } catch {
        return fallback;
      }
    },
    shorthands: () => shorthands(),
    inspect: ({ id }) => engine.inspect({ id }),
    onDidChange: ({ listener }) => engine.onDidChange({ listener }),
  };
}

module.exports = { createSettingsService };
