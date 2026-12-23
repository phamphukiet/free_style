// undefined-name.js
// UC-03: Reports undeclared identifiers and suggests closest in-scope replacements.

const { collectInScopeDeclarations } = require("../scope");
const { levenshtein } = require("./syntax");

const BUILTINS = {
  python: new Set([
    "print", "len", "range", "int", "str", "float", "bool", "list", "dict",
    "set", "tuple", "open", "type", "isinstance", "issubclass", "enumerate",
    "zip", "map", "filter", "sum", "min", "max", "abs", "sorted", "any", "all",
    "Exception", "ValueError", "TypeError", "KeyError", "IndexError",
    "RuntimeError", "AttributeError", "ImportError", "FileNotFoundError",
    "True", "False", "None", "self", "cls", "super", "object", "input",
    "round", "chr", "ord", "hex", "bin", "id", "dir", "repr", "hasattr",
    "getattr", "setattr", "delattr", "callable", "iter", "next", "reversed",
    "slice", "format", "hash", "pow", "divmod", "vars", "locals", "globals",
    "__name__", "__file__", "__doc__",
  ]),
  javascript: new Set([
    "console", "window", "document", "globalThis", "Math", "JSON", "Object",
    "Array", "String", "Number", "Boolean", "Date", "RegExp", "Error",
    "TypeError", "RangeError", "SyntaxError", "Promise", "Map", "Set",
    "WeakMap", "WeakSet", "Symbol", "BigInt", "parseInt", "parseFloat",
    "isNaN", "isFinite", "setTimeout", "clearTimeout", "setInterval",
    "clearInterval", "requestAnimationFrame", "fetch", "URL",
    "URLSearchParams", "CustomEvent", "Event", "require", "module", "exports",
    "__dirname", "__filename", "process", "Buffer", "undefined", "NaN",
    "Infinity", "this", "super", "arguments", "true", "false", "null",
  ]),
  typescript: new Set([
    "console", "window", "document", "globalThis", "Math", "JSON", "Object",
    "Array", "String", "Number", "Boolean", "Date", "RegExp", "Error",
    "TypeError", "RangeError", "SyntaxError", "Promise", "Map", "Set",
    "WeakMap", "WeakSet", "Symbol", "BigInt", "parseInt", "parseFloat",
    "isNaN", "isFinite", "setTimeout", "clearTimeout", "setInterval",
    "clearInterval", "requestAnimationFrame", "fetch", "URL",
    "URLSearchParams", "CustomEvent", "Event", "require", "module", "exports",
    "__dirname", "__filename", "process", "Buffer", "undefined", "NaN",
    "Infinity", "this", "super", "arguments", "true", "false", "null",
  ]),
};

function isInSkipRanges(line, skipRanges) {
  return skipRanges.some((r) => line >= r.startLine && line <= r.endLine);
}

function hasWildcardInAncestors(scope) {
  let cur = scope;
  while (cur) {
    if (cur.hasWildcardImport) return true;
    cur = cur.parent;
  }
  return false;
}

function findClosestDeclaration(name, decls, isReturn) {
  if (!decls.length) return null;

  let best = null;
  let bestScore = Infinity;
  for (const d of decls) {
    const dist = levenshtein(name, d.name);
    const maxDist = Math.max(2, Math.floor(d.name.length / 2));
    if (dist <= maxDist && dist < bestScore) {
      bestScore = dist;
      best = d;
    }
  }

  if (!best && isReturn) {
    const unusedLocals = decls.filter((d) => !d.used && d.kind === "variable");
    if (unusedLocals.length > 0) {
      best = unusedLocals[unusedLocals.length - 1];
    }
  }

  return best;
}

function checkUndefinedNames({ scopeTable, languageId, skipRanges = [] }) {
  const diagnostics = [];
  const fixes = [];
  const builtins = BUILTINS[languageId] || new Set();

  for (const scope of scopeTable.allScopes) {
    if (hasWildcardInAncestors(scope)) continue;

    for (const ref of scope.references) {
      if (ref.resolved) continue;
      if (builtins.has(ref.name)) continue;
      if (isInSkipRanges(ref.startLine, skipRanges)) continue;

      const id = `undefined:${ref.startLine}:${ref.startCol}:${ref.name}`;
      diagnostics.push({
        id,
        rule: "undefined-name",
        severity: "error",
        message: `'${ref.name}' is not declared`,
        name: ref.name,
        isReturn: ref.isReturn,
        startLine: ref.startLine,
        startCol: ref.startCol,
        endLine: ref.endLine,
        endCol: ref.endCol,
      });

      const decls = collectInScopeDeclarations({
        scopeTable,
        line: ref.startLine,
      });
      const candidate = findClosestDeclaration(ref.name, decls, ref.isReturn);
      if (candidate) {
        fixes.push({
          diagnosticId: id,
          title: `Change to '${candidate.name}'`,
          targetName: candidate.name,
          edits: [
            {
              startLine: ref.startLine,
              startCol: ref.startCol,
              endLine: ref.endLine,
              endCol: ref.endCol,
              text: candidate.name,
            },
          ],
        });
      }
    }
  }

  return { diagnostics, fixes };
}

module.exports = { checkUndefinedNames };
