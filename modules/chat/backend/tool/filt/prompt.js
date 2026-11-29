// prompt.js
// Câu lệnh gửi cho agent: từ câu của người dùng, trả về ["module", "lệnh", [giá trị]].
// Danh sách lệnh của mode được ghép vào cuối câu lệnh.

const SYSTEM = `From the prompt, return the following in the format ["module", "command", "array of values"]. The returned command belongs to the list below. Reply with the JSON array only.
VD:
"xoá ext auto save" -> ["extension", "remove", ["auto save"]]
"đổi theme sang dark" -> ["settings", "change", ["theme", "dark"]]
List (module: command(arguments)):`;

// 1 lệnh thành 1 dòng, VD "settings: change(target, value)".
function describe(command) {
  const names = Object.keys(command.args ?? {}).join(", ");
  return `${command.module}: ${command.name}(${names})`;
}

// extra: chữ thêm cuối câu lệnh (không bắt buộc), VD hướng dẫn viết code cho lệnh tạo ext.
function systemOf({ commands, extra = "" }) {
  const list = commands.map(describe).join("\n");
  return [SYSTEM, list, extra].filter(Boolean).join("\n");
}

const retryText = ({ text, message }) =>
  `${text}\n\n(Rejected: ${message}. Reply with the JSON array only.)`;

module.exports = { systemOf, retryText };
