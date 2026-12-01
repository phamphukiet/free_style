// index.js
// Điều phối: pick → kiểm tra đối tượng đã có chưa → (chạy lệnh | fill creator → chạy).
// Trả { handled, content } hoặc { handled:false, notice } để chat tự do xử lý.

const { toSchema } = require("../../../../../shared/command/args.js");
const { createLog } = require("../../../../../shared/log");
const reply = require("../reply-format");
const { resolveEntities } = require("../resolve-entity");
const { candidatesOf } = require("./candidates");
const { execute } = require("./execute");
const { pick } = require("./pick");
const { fill } = require("./fill");

const log = createLog({ filename: __filename, topic: "command" });

const PASS = Object.freeze({ handled: false, notice: "" });
const handled = (content) => ({ handled: true, content });

function toChat({ reason, notice = "" }) {
  log.say({ task: "Chat", message: reason });
  return { handled: false, notice };
}

const noticeOf = ({ kind, message }) =>
  kind === "infra"
    ? `Bộ lọc lệnh tạm không dùng được: ${message}. Đã chuyển sang chat tự do.`
    : "Chưa hiểu yêu cầu thành lệnh, đã chuyển sang chat tự do.";

async function create({ creator, text, route }) {
  const filled = await fill({ command: creator, text, route });
  if (!filled.ok) {
    return toChat({
      reason: `fill ${filled.message}`,
      notice: noticeOf(filled),
    });
  }
  const done = await execute({ command: creator, args: filled.args });
  return handled(done.content);
}

async function run({ picked, commands, text, route }) {
  const { command, args } = picked;
  const creator = commands.find((c) => c.creator);
  if (command.creator) return create({ creator: command, text, route });

  const found = await resolveEntities({
    schema: toSchema(command.args),
    values: args,
  });
  if (found.crowded) return handled(reply.crowded(found.crowded));
  if (found.args) {
    const done = await execute({
      command,
      args: found.args,
      targets: found.targets,
    });
    return handled(done.content);
  }
  // Đối tượng chưa có: chỉ tạo mới khi lệnh không phá huỷ (xoá cái không có không được thành tạo).
  if (!creator || command.danger) return handled(reply.missing(found.missing));
  return create({ creator, text, route });
}

async function filter({ text, mode, route }) {
  const commands = candidatesOf({ mode });
  if (commands.length === 0) return toChat({ reason: "no commands" });
  const picked = await pick({ commands, text, route });
  if (!picked.ok) {
    return toChat({
      reason: `pick ${picked.message}`,
      notice: noticeOf(picked),
    });
  }
  if (picked.free) return toChat({ reason: "free" });
  return run({ picked, commands, text, route });
}

/** @param {{ text: string, mode: string, route?: object }} args */
function runFilt({ text, mode, route }) {
  if (!mode) return Promise.resolve(PASS);
  return log.say({
    task: "Filter",
    message: text,
    run: () => filter({ text, mode, route }),
    fallback: PASS,
  });
}

module.exports = { runFilt };
