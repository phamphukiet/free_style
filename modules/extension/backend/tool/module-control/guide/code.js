// code.js
// Text the fill prompt gives the agent so it writes valid extension source.
// Syntax is the fixed contract; names come from surface-guide.js at call time.

const { AUTO_SAVE, SAVE_ON_CLOSE } = require("./examples");
const { surfaceGuide } = require("./examples_with_pack");

const SYNTAX = [
  "complete JavaScript source (CommonJS, no require/process/fs).",
  "Shape: module.exports = { name, settings, pack, events, run({ settings, commands }) }.",
  "settings: { key: { label, default, options?, unit?, sets? } }; default must be one of options.",
  'sets:"--css-var" writes that CSS variable; such a setting needs no run().',
  'events: { "module.event": (detail, { settings, commands }) => ... } (names from the list below).',
  "pack: { label?, styles?: [{ module, part, state?: hover|active|focus, css: { prop: value } }],",
  "  slots?: [{ module, slot, items: [{ label, command: { module, name, args } }] }] }.",
  "css value: plain CSS text up to 200 chars, var(--declared), or url($asset.<id>); no other url() or functions.",
  "Declare every tunable value under settings. A value the user states becomes the DEFAULT.",
  "Do not add an enabled setting: the extension switch already does that.",
  "If the request needs a part, slot, variable or event that is not listed, reply ASK: saying what is missing. Never invent names.",
  "pack.styles may only use a module, part and var listed below; if none is listed, omit pack.",
].join(" ");

/** Lazy: the catalog and bus must exist before this is read. */
function guideText() {
  return [
    SYNTAX,
    surfaceGuide(),
    `Example (settings + run):\n${AUTO_SAVE}`,
    `Example (event only):\n${SAVE_ON_CLOSE}`,
  ].join("\n");
}

module.exports = { guideText };
