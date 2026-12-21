// index.js
// Chỉ khai báo phần khác biệt của Gemini; logic IPC dùng chung nằm ở
// modules/api/backend/provider-factory.js. Gemini không cần validate riêng
// (dùng mặc định: gọi thử listModels).

const { chatCompletion, listModels } = require("./gemini-client.js");
// const { chatWithTools } = require("./gemini-tools.js");
const { MAX_FILE_MB, listModelsUrl } = require("./const.js");
const { registerProvider } = require("../../../backend/provider-factory.js");

async function validate(apiKey) {
  const response = await fetch(listModelsUrl(apiKey));
  if (response.ok) return { success: true };
  const err = await response.json().catch(() => ({}));
  return {
    success: false,
    message:
      err?.error?.message || "Key không hợp lệ hoặc bị từ chối truy cập.",
  };
}

function register() {
  registerProvider({
    id: "gemini",
    aliases: ["google"],
    maxFileMB: MAX_FILE_MB,
    client: { chatCompletion, listModels },
    keyPrompt: {
      label: "Nhập API Key cho Google Gemini (AIza...):",
      name: "Gemini Key",
    },
    validate,
  });
}

module.exports = { register, MAX_FILE_MB };
