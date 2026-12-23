// return-value.js
// UC-06: Suggests return expressions when the cursor is after "return ".

const { collectInScopeDeclarations } = require("../scope");

function suggestReturnValue({ text, position, scopeTable }) {
  const { lineNumber = 1, column = 1 } = position || {};
  const lines = text.split(/\r?\n/);
  const lineText = lines[lineNumber - 1] || "";
  const prefix = lineText.slice(0, column - 1);

  const match = prefix.match(/\breturn\s+([A-Za-z_0-9]*)$/);
  if (!match) return [];

  const typed = match[1] || "";
  const decls = collectInScopeDeclarations({ scopeTable, line: lineNumber }).filter(
    (d) =>
      (d.kind === "variable" || d.kind === "param") &&
      d.startLine < lineNumber &&
      d.name.startsWith(typed),
  );

  // Rank: unused variables first, then most recently declared.
  decls.sort((a, b) => {
    if (a.used !== b.used) return a.used ? 1 : -1;
    return b.startLine - a.startLine;
  });

  return decls.slice(0, 3).map((d) => ({
    label: d.name,
    insertText: d.name.slice(typed.length),
    range: {
      startLine: lineNumber,
      startCol: column,
      endLine: lineNumber,
      endCol: column,
    },
  }));
}

module.exports = { suggestReturnValue };
