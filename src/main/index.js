// index.js
// Entry point của main process. Trách nhiệm duy nhất: khởi động vòng đời app
// và gọi các hàm setup (window, menu) đúng thời điểm. Không chứa logic UI.

const { app, BrowserWindow } = require("electron");
const { createWindow } = require("./window");
const { buildAppMenu } = require("./menu");
const { registerWindowIpc } = require("./ipc");

let mainWindow = null;

function initApp() {
  mainWindow = createWindow();
}

app.whenReady().then(() => {
  buildAppMenu();
  registerWindowIpc();
  initApp();
  console.log(
    "[storage] global dir:",
    require("../../shared/storage").registry.getGlobalDir(),
  );
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      initApp();
    }
  });
});

// Đóng hết cửa sổ → thoát app, trừ macOS (thông lệ chuẩn của app macOS
// là vẫn chạy nền cho tới khi người dùng Cmd+Q).
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
