// table.js
// The single table prompt, parser, guard and runner read. No code switches on op names.
//   op = { kind: "observe"|"write", shape: "paths"|"pairs", danger, usage, doc,
//          check?, apply?, run }

const observe = require("./observe");
const write = require("./write");
const patchOps = require("./patch");

const table = { ...observe, ...write, ...patchOps };

const opOf = (name) => (Object.hasOwn(table, name) ? table[name] : null);
const shapeOf = (name) => opOf(name)?.shape ?? null;

module.exports = { table, opOf, shapeOf };
