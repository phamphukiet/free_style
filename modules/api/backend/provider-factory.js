// provider-factory.js
// Trách nhiệm duy nhất: registerProvider(config) — đăng ký IPC handler +
// đăng ký vào chat provider registry. Thêm provider mới (chatgpt, gemini...)
// KHÔNG cần sửa file này.

const { ipcMain } = require("electron");
const {
  registerCapability,
} = require("../../../shared/core/capability-registry.js");
const { CHANNEL } = require("./const.js");

function registerProvider(config) {
  const { id, client, maxFileMB = 100, aliases = [], validate } = config;

  const validateFn =
    validate ||
    (client?.listModels
      ? async (apiKey) => {
          const models = await client.listModels({ apiKey }).catch(() => []);
          return Array.isArray(models) && models.length > 0
            ? { success: true }
            : { success: false, message: "Key không hợp lệ." };
        }
      : async () => ({ success: true }));

  ipcMain.handle(CHANNEL.createKey(id), () => null);

  ipcMain.handle(CHANNEL.validateKey(id), async (event, keyData) => {
    try {
      return await validateFn(keyData.value);
    } catch (error) {
      return { success: false, message: error.message };
    }
  });

  ipcMain.handle(CHANNEL.listModels(id), (event, apiKey) =>
    client.listModels ? client.listModels({ apiKey }) : [],
  );

  ipcMain.handle(CHANNEL.fileLimit(id), () => maxFileMB);

  registerCapability({ id, kind: "provider", client, aliases, validate: validateFn });
}

module.exports = { registerProvider };
