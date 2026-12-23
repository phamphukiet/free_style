// classify.js
// Expands selection to full lines and classifies it as comment, header, or block (UC-01).

const LINE_COMMENT_RE = /^(\/\/|#|--|;)/;
const BLOCK_LINE_RE = /^(\/\*|\*\/|\*|<!--|-->|"""|''')/;

const HEADER_PATTERNS = [
  /^(export\s+)?(default\s+)?(async\s+)?(function\*?|class)\b/,
  /^(export\s+)?(const|let|var)\s+\w+\s*=\s*(async\s+)?(\([^)]*\)|[a-zA-Z_$]\w*)\s*=>/,
  /^(public|private|protected|static|async|get|set|\s)*[a-zA-Z_$]\w*\s*\([^;]*\)\s*\{?\s*$/,
  /^(async\s+)?def\s+\w+\s*\(/,
  /^(fn|func|struct|interface)\s+\w+/,
];

export function expandToFullLines({ model, selection }) {
  const startLine = selection.startLineNumber;
  let endLine = selection.endLineNumber;
  if (endLine > startLine && selection.endColumn === 1) endLine -= 1;
  return {
    startLineNumber: startLine,
    startColumn: 1,
    endLineNumber: endLine,
    endColumn: model.getLineMaxColumn(endLine),
  };
}

function isAllComments(lines) {
  let inBlock = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (inBlock) {
      if (line.includes("*/") || line.includes("-->")) inBlock = false;
      continue;
    }
    if (line.startsWith("/*") && !line.includes("*/")) {
      inBlock = true;
      continue;
    }
    if (line.startsWith("<!--") && !line.includes("-->")) {
      inBlock = true;
      continue;
    }
    if (!LINE_COMMENT_RE.test(line) && !BLOCK_LINE_RE.test(line)) return false;
  }
  return true;
}

export function classifySelection({ model, range }) {
  const text = model.getValueInRange(range);
  const nonEmpty = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (!nonEmpty.length) return "block";
  if (isAllComments(nonEmpty)) return "comment";
  if (nonEmpty.length === 1) {
    const line = nonEmpty[0].trim();
    if (HEADER_PATTERNS.some((re) => re.test(line))) return "header";
  }
  return "block";
}
