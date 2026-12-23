// change.js
// UC-08: Tracks function snapshots and suggests updates after a function is edited.

const { parseCode } = require("../parser");
const { buildScopeTable } = require("../scope");

// filePath -> Map<fnKey, snapshot>
const snapshots = new Map();

function buildFunctionSnapshot(fn) {
  const variables = [];
  let hasReturn = false;
  for (const decl of fn.scope.declarations.values()) {
    if (decl.kind === "variable") variables.push(decl.name);
    if (decl.inReturn) hasReturn = true;
  }
  return {
    name: fn.name,
    startLine: fn.startLine,
    endLine: fn.endLine,
    params: [...fn.params],
    variables,
    hasReturn,
    isAsync: fn.isAsync,
  };
}

function getFileSnapshots(filePath) {
  if (!snapshots.has(filePath)) snapshots.set(filePath, new Map());
  return snapshots.get(filePath);
}

async function updateSnapshot({ action, filePath = "", lineNumber = 1, text = "", languageId = "" }) {
  if (!filePath) return { ok: false };
  if (action === "clear") {
    snapshots.delete(filePath);
    return { ok: true };
  }

  const parsed = await parseCode({ text, languageId });
  if (!parsed.ok) return { ok: false };
  const scopeTable = buildScopeTable({ tree: parsed.tree, languageId });
  const fn = scopeTable.functions.find(
    (f) => lineNumber >= f.startLine && lineNumber <= f.endLine,
  );
  if (!fn || fn.name === "<anonymous>") return { ok: true, found: false };

  const fileMap = getFileSnapshots(filePath);
  if (action === "enter") {
    if (!fileMap.has(fn.name)) {
      fileMap.set(fn.name, buildFunctionSnapshot(fn));
    }
  } else if (action === "leave") {
    if (!parsed.tree.rootNode.hasError) {
      fileMap.set(fn.name, buildFunctionSnapshot(fn));
    }
  }
  return { ok: true, found: true, name: fn.name };
}

function checkFunctionChanges({ filePath = "", scopeTable, text = "" }) {
  const diagnostics = [];
  const fixes = [];
  if (!filePath || !snapshots.has(filePath)) {
    return { diagnostics, fixes };
  }

  const fileMap = snapshots.get(filePath);
  const lines = text.split(/\r?\n/);

  for (const fn of scopeTable.functions) {
    if (fn.name === "<anonymous>") continue;
    const prev = fileMap.get(fn.name);
    if (!prev) continue;

    // 1. Function became async -> suggest adding await at call sites in same file.
    if (!prev.isAsync && fn.isAsync) {
      for (const scope of scopeTable.allScopes) {
        for (const ref of scope.references) {
          if (ref.name !== fn.name) continue;
          if (ref.startLine >= fn.startLine && ref.startLine <= fn.endLine) continue;
          const lineText = lines[ref.startLine - 1] || "";
          const before = lineText.slice(0, ref.startCol - 1);
          if (/\bawait\s+$/.test(before)) continue;

          const id = `change-async:${ref.startLine}:${ref.startCol}:${fn.name}`;
          diagnostics.push({
            id,
            rule: "function-change",
            severity: "warning",
            message: `'${fn.name}' is now async; consider awaiting this call`,
            startLine: ref.startLine,
            startCol: ref.startCol,
            endLine: ref.endLine,
            endCol: ref.endCol,
          });
          fixes.push({
            diagnosticId: id,
            title: `Add 'await' before '${fn.name}'`,
            edits: [
              {
                startLine: ref.startLine,
                startCol: ref.startCol,
                endLine: ref.startLine,
                endCol: ref.startCol,
                text: "await ",
              },
            ],
          });
        }
      }
    }

    // 2. Parameters changed -> warn call sites in same file.
    if (prev.params.join(",") !== fn.params.join(",")) {
      for (const scope of scopeTable.allScopes) {
        for (const ref of scope.references) {
          if (ref.name !== fn.name) continue;
          if (ref.startLine >= fn.startLine && ref.startLine <= fn.endLine) continue;
          const id = `change-params:${ref.startLine}:${ref.startCol}:${fn.name}`;
          diagnostics.push({
            id,
            rule: "function-change",
            severity: "warning",
            message: `Parameters of '${fn.name}' changed (${prev.params.join(", ")}) -> (${fn.params.join(", ")})`,
            startLine: ref.startLine,
            startCol: ref.startCol,
            endLine: ref.endLine,
            endCol: ref.endCol,
          });
        }
      }
    }
  }

  return { diagnostics, fixes };
}

module.exports = { updateSnapshot, checkFunctionChanges };
