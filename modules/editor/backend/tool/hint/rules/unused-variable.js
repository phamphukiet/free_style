// unused-variable.js
// UC-04: Reports assigned-but-unused variables with red highlight and quick fixes.

function isInSkipRanges(line, skipRanges) {
  return skipRanges.some((r) => line >= r.startLine && line <= r.endLine);
}

function checkUnusedVariables({ scopeTable, skipRanges = [] }) {
  const diagnostics = [];
  const fixes = [];

  for (const scope of scopeTable.allScopes) {
    for (const decl of scope.declarations.values()) {
      if (decl.kind !== "variable") continue;
      if (decl.used) continue;
      if (isInSkipRanges(decl.startLine, skipRanges)) continue;

      const id = `unused:${decl.startLine}:${decl.startCol}:${decl.name}`;
      diagnostics.push({
        id,
        rule: "unused-variable",
        severity: "error",
        highlight: "red",
        message: `'${decl.name}' is assigned but unused`,
        name: decl.name,
        scopeId: scope.id,
        startLine: decl.startLine,
        startCol: decl.startCol,
        endLine: decl.endLine,
        endCol: decl.endCol,
      });

      fixes.push({
        diagnosticId: id,
        title: `Delete unused '${decl.name}'`,
        edits: [
          {
            startLine: decl.startLine,
            startCol: 1,
            endLine: decl.startLine + 1,
            endCol: 1,
            text: "",
          },
        ],
      });
    }
  }

  return { diagnostics, fixes };
}

module.exports = { checkUnusedVariables };
