// fill.js
// Nhịp 2: điền tham số cho lệnh creator. Câu trả lời gồm 1 mảng JSON (tham số thường)
// rồi mỗi tham số generated (VD code ext) là 1 khối ```, lấy nguyên văn.

const {
  argsError,
  describeArgs,
  fromValues,
  generatedKeys,
} = require("../../../../../shared/command/args.js");
const config = require("../../config");
const { converse } = require("./converse");

const SYSTEM = `Fill in the arguments of a command from the user's request.
Reply with a JSON array of the plain arguments in order, then one fenced code block for each generated argument, in order. Nothing else.
Arguments:`;

const FENCE = /```[\w-]*\n([\s\S]*?)```/g;

function systemOf({ command }) {
  const lines = describeArgs({ schema: command.args }).map((l) => `- ${l}`);
  const guide = command.guide ? `Guide:\n${command.guide}` : "";
  return [SYSTEM, ...lines, guide].filter(Boolean).join("\n");
}

function readValues(raw) {
  const head = String(raw ?? "").replace(FENCE, "");
  const found = /\[[\s\S]*\]/.exec(head);
  if (!found) return { error: "reply has no JSON array" };
  try {
    const values = JSON.parse(found[0]);
    return Array.isArray(values) ? { values } : { error: "not an array" };
  } catch (error) {
    return { error: `reply is not valid JSON (${error.message})` };
  }
}

const readBlocks = (raw) =>
  [...String(raw ?? "").matchAll(FENCE)].map((m) => m[1].replace(/\n$/, ""));

function makeCheck({ command }) {
  const schema = command.args;
  return (raw) => {
    const read = readValues(raw);
    if (read.error) return { ok: false, message: read.error };
    const blocks = readBlocks(raw);
    const generated = Object.fromEntries(
      generatedKeys({ schema })
        .map((key, i) => [key, blocks[i]])
        .filter(([, code]) => code !== undefined),
    );
    const args = {
      ...fromValues({ schema, values: read.values }),
      ...generated,
    };
    const error = argsError({ schema, args });
    return error ? { ok: false, message: error } : { ok: true, args };
  };
}

/** @param {{ command: object, text: string, route?: object }} args */
function fill({ command, text, route }) {
  return converse({
    label: "fill",
    system: systemOf({ command }),
    text,
    check: makeCheck({ command }),
    route,
    retries: config.routerRetries,
    ms: config.fillTimeoutMs,
  });
}

module.exports = { fill };
