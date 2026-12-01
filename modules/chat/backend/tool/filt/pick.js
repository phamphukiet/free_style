// pick.js
// Nhịp 1: agent chọn ["module", "command", ["value", ...]] từ danh sách lệnh của mode.
// Lệnh creator chỉ cần chọn được, tham số do nhịp 2 (fill) điền.

const {
  argsError,
  fromValues,
  plainKeys,
} = require("../../../../../shared/command/args.js");
const config = require("../../config");
const { converse } = require("./converse");

const SYSTEM = `Pick ONE command for the user's request. Reply with a JSON array only: ["module", "command", ["value", ...]].
Values are the command arguments in order, [] when none. Write names of existing things as short English keywords.
If the user wants something that does not exist yet, pick the command that creates it.
If no command fits, reply ["chat", "free", []].
Examples:
"xoá ext auto save" -> ["extension","remove",["auto save"]]
"đổi theme sang dark" -> ["settings","change",["theme","dark"]]
Commands (module: command(arguments) - label):`;

const describe = (c) =>
  `${c.module}: ${c.name}(${plainKeys({ schema: c.args }).join(", ")}) - ${c.label}`;

const { askTool } = require("../../../../../shared/command/ask.js");

const TOOL = {
  name: "pick",
  description: "Choose the command for the user's request.",
  parameters: {
    type: "object",
    properties: {
      module: {
        type: "string",
        description: 'module name, or "chat" if nothing fits',
      },
      command: {
        type: "string",
        description: 'command name, or "free" if nothing fits',
      },
      values: {
        type: "array",
        items: { type: "string" },
        description: "arguments in order, [] when none",
      },
    },
    required: ["module", "command"],
  },
};

// Trả về chuỗi mảng JSON để check/parse hiện có dùng lại, không phải sửa.
const askPick = async ({ system, text, route }) => {
  const args = await askTool({ system, text, route, tool: TOOL });
  return JSON.stringify([args.module, args.command, args.values ?? []]);
};

function parse(raw) {
  const found = /\[[\s\S]*\]/.exec(String(raw ?? ""));
  if (!found) return { error: "reply has no JSON array" };
  try {
    const [module, name, values = []] = JSON.parse(found[0]);
    return { module, name, values: [].concat(values) };
  } catch (error) {
    return { error: `reply is not valid JSON (${error.message})` };
  }
}

const isFree = ({ module, name }) => module === "chat" && name === "free";

function makeCheck({ commands }) {
  return (raw) => {
    const parsed = parse(raw);
    if (parsed.error) return { ok: false, message: parsed.error };
    if (isFree(parsed)) return { ok: true, free: true };
    const id = `${parsed.module}.${parsed.name}`;
    const command = commands.find(
      (c) => c.module === parsed.module && c.name === parsed.name,
    );
    if (!command) return { ok: false, message: `"${id}" is not in the list` };
    if (command.creator) return { ok: true, command, args: {} };
    const args = fromValues({ schema: command.args, values: parsed.values });
    const error = argsError({ schema: command.args, args });
    return error
      ? { ok: false, message: `${id}: ${error}` }
      : { ok: true, command, args };
  };
}

/** @param {{ commands: object[], text: string, route?: object }} args */
function pick({ commands, text, route }) {
  return converse({
    label: "pick",
    system: [SYSTEM, ...commands.map(describe)].join("\n"),
    text,
    check: makeCheck({ commands }),
    route,
    retries: config.routerRetries,
    ms: config.pickTimeoutMs,
    ask: askPick,
  });
}

module.exports = { pick };
