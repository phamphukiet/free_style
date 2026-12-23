// declare.js
// UC-07: Suggests a variable declaration when the cursor is on an undeclared name.

const { getScopeAt, resolveDeclaration } = require("../scope");

function suggestDeclareVariable({ text, position, languageId, scopeTable }) {
  const { lineNumber = 1, column = 1 } = position || {};
  const lines = text.split(/\r?\n/);
  const lineText = lines[lineNumber - 1] || "";

  // Do not suggest declaration on a return line (handled by return-value).
  if (/^\s*return\b/.test(lineText)) return [];

  const scope = getScopeAt({ scopeTable, line: lineNumber });
  const ref = scope.references.find(
    (r) =>
      !r.resolved &&
      r.startLine === lineNumber &&
      column >= r.startCol &&
      column <= r.endCol + 1,
  );
  if (!ref) return [];
  if (resolveDeclaration(scope, ref.name)) return [];

  const indent = (lineText.match(/^(\s*)/) || ["", ""])[1];
  const declLine =
    languageId === "python"
      ? `${indent}${ref.name} = None\n`
      : `${indent}const ${ref.name} = ;\n`;

  return [
    {
      label: `Declare '${ref.name}'`,
      insertText: declLine,
      range: {
        startLine: lineNumber,
        startCol: 1,
        endLine: lineNumber,
        endCol: 1,
      },
      isDeclaration: true,
    },
  ];
}

module.exports = { suggestDeclareVariable };
