// ipc.js
// Thêm asset ảnh: chọn file qua hộp thoại (KHÔNG nhận path từ renderer) hoặc URL https.
// Ảnh lưu data URI trong JSON nên giới hạn 3MB; chuyển sang blob là việc giai đoạn sau.

const { dialog, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { registerCommands } = require("../ipc/commands");
const { registerAsset, listAssets } = require("./registry");

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};
const MAX_BYTES = 3 * 1024 * 1024;
const FILTERS = [
  { name: "Image", extensions: ["png", "jpg", "jpeg", "webp", "gif"] },
];

const hash = (content) =>
  crypto.createHash("sha1").update(content).digest("hex").slice(0, 12);

function readImage({ file }) {
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime) throw new Error("Chỉ nhận ảnh png, jpg, webp, gif");
  const buffer = fs.readFileSync(file);
  if (buffer.length > MAX_BYTES) throw new Error("Ảnh quá lớn (tối đa 3MB)");
  return { buffer, mime };
}

async function pick() {
  const result = await dialog.showOpenDialog(BrowserWindow.getFocusedWindow(), {
    properties: ["openFile"],
    filters: FILTERS,
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const { buffer, mime } = readImage({ file: result.filePaths[0] });
  const source = `data:${mime};base64,${buffer.toString("base64")}`;
  return registerAsset(`img-${hash(buffer)}`, source);
}

function addUrl({ url }) {
  if (typeof url !== "string" || !/^https:\/\/[^\s"'()\\]+$/.test(url))
    throw new Error("Chỉ nhận URL https");
  return registerAsset(`url-${hash(url)}`, url);
}

function registerAssetsIpc() {
  registerCommands({
    prefix: "assets",
    commands: {
      pick,
      addUrl,
      list: () => Object.keys(listAssets()),
    },
  });
}

module.exports = { registerAssetsIpc };
