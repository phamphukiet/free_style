// indent.js
// Resolves full function/class block range for Python using indentation levels.

const indentOf = (line) => line.match(/^(\s*)/)[1].length;

export function findIndentRange({ model, startLine }) {
  const totalLines = model.getLineCount();
  const headerText = model.getLineContent(startLine);
  const baseIndent = indentOf(headerText);
  let lastBodyLine = startLine;

  for (let line = startLine + 1; line <= totalLines; line += 1) {
    const content = model.getLineContent(line);
    if (!content.trim()) continue;
    if (indentOf(content) > baseIndent) {
      lastBodyLine = line;
      continue;
    }
    break;
  }

  if (lastBodyLine === startLine && headerText.trim().endsWith(":")) {
    return null;
  }
  return {
    startLineNumber: startLine,
    startColumn: 1,
    endLineNumber: lastBodyLine,
    endColumn: model.getLineMaxColumn(lastBodyLine),
  };
}
