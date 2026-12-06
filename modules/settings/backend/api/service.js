// service.js
// Hợp đồng công khai CHỈ ĐỌC cho module main khác (capability service "settings").
// Dùng: getService({ id: "settings", needs: ["get"], fallback }).
const { shorthands } = require("../manifest/targets");

const NO_SEARCH = () => [];

function createSettingsService({ engine, search = NO_SEARCH }) {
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
    search: (request) => search(request),
  };
}

module.exports = { createSettingsService };
