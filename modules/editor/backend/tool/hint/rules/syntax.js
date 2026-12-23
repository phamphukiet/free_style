// syntax.js
// UC-02: Detects syntax errors and misspelled keywords in tree-sitter ASTs.

const KEYWORDS = {
  python: [
    "def", "return", "import", "from", "class", "if", "elif", "else",
    "for", "while", "try", "except", "finally", "with", "as", "async",
    "await", "pass", "break", "continue", "raise", "yield", "lambda",
    "global", "nonlocal", "assert", "del", "in", "is", "not", "and", "or",
  ],
  javascript: [
    "function", "const", "let", "var", "return", "import", "export", "from",
    "class", "if", "else", "for", "while", "do", "switch", "case", "break",
    "continue", "try", "catch", "finally", "throw", "async", "await",
    "yield", "default", "new", "typeof", "instanceof", "in", "of",
  ],
  typescript: [
    "function", "const", "let", "var", "return", "import", "export", "from",
    "class", "if", "else", "for", "while", "do", "switch", "case", "break",
    "continue", "try", "catch", "finally", "throw", "async", "await",
    "yield", "default", "new", "typeof", "instanceof", "in", "of",
    "interface", "type", "enum", "implements", "extends",
  ],
};

const FUNCTION_TYPES = new Set([
  "function_definition",
  "function_declaration",
  "function_expression",
  "arrow_function",
  "method_definition",
]);

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

function findClosestKeyword(word, languageId) {
  const list = KEYWORDS[languageId];
  if (!list || !word || word.length < 2) return null;
  if (list.includes(word)) return null;

  let best = null;
  let bestDist = Infinity;
  const maxDist = word.length <= 4 ? 1 : 2;
  for (const kw of list) {
    if (Math.abs(kw.length - word.length) > maxDist) continue;
    const d = levenshtein(word, kw);
    if (d <= maxDist && d < bestDist) {
      bestDist = d;
      best = kw;
    }
  }
  return best;
}

function findEnclosingFunctionRange(node) {
  let cur = node.parent;
  while (cur) {
    if (FUNCTION_TYPES.has(cur.type)) {
      return {
        startLine: cur.startPosition.row + 1,
        endLine: cur.endPosition.row + 1,
      };
    }
    cur = cur.parent;
  }
  return null;
}

function checkSyntaxAndKeywords({ tree, text, languageId }) {
  const diagnostics = [];
  const fixes = [];
  const keywordReplacements = [];
  const errorFunctionRanges = [];
  const seenKeys = new Set();

  function visit(node) {
    if (!node) return;

    if (node.type === "ERROR") {
      const firstWordMatch = node.text.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
      const word = firstWordMatch ? firstWordMatch[1] : null;
      const suggestedKw = word ? findClosestKeyword(word, languageId) : null;

      if (suggestedKw) {
        const startLine = node.startPosition.row + 1;
        const startCol = node.startPosition.column + 1;
        const endLine = startLine;
        const endCol = startCol + word.length;
        const key = `kw:${startLine}:${startCol}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          const id = `keyword:${startLine}:${startCol}`;
          diagnostics.push({
            id,
            rule: "keyword",
            severity: "error",
            message: `Invalid keyword '${word}'`,
            startLine,
            startCol,
            endLine,
            endCol,
          });
          fixes.push({
            diagnosticId: id,
            title: `Change to '${suggestedKw}'`,
            edits: [
              { startLine, startCol, endLine, endCol, text: suggestedKw },
            ],
          });
          keywordReplacements.push({
            startOffset: node.startIndex,
            endOffset: node.startIndex + word.length,
            text: suggestedKw,
          });
        }
        return;
      }

      const startLine = node.startPosition.row + 1;
      const startCol = node.startPosition.column + 1;
      const endLine = node.endPosition.row + 1;
      const endCol = Math.max(node.endPosition.column + 1, startCol + 1);
      const key = `syn:${startLine}:${startCol}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        diagnostics.push({
          id: `syntax:${startLine}:${startCol}`,
          rule: "syntax",
          severity: "error",
          message: "Syntax error",
          startLine,
          startCol,
          endLine,
          endCol,
        });
        const fnRange = findEnclosingFunctionRange(node);
        if (fnRange) errorFunctionRanges.push(fnRange);
      }
      return;
    }

    if (node.isMissing) {
      const startLine = node.startPosition.row + 1;
      const startCol = node.startPosition.column + 1;
      const key = `miss:${startLine}:${startCol}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        diagnostics.push({
          id: `syntax:${startLine}:${startCol}`,
          rule: "syntax",
          severity: "error",
          message: `Missing '${node.type}'`,
          startLine,
          startCol,
          endLine: startLine,
          endCol: startCol + 1,
        });
        const fnRange = findEnclosingFunctionRange(node);
        if (fnRange) errorFunctionRanges.push(fnRange);
      }
      return;
    }

    if (node.hasError) {
      for (let i = 0; i < node.childCount; i++) {
        visit(node.child(i));
      }
    }
  }

  if (tree?.rootNode?.hasError) {
    visit(tree.rootNode);
  }

  return { diagnostics, fixes, keywordReplacements, errorFunctionRanges };
}

function applyKeywordReplacements({ text, replacements }) {
  if (!replacements.length) return text;
  const sorted = [...replacements].sort((a, b) => b.startOffset - a.startOffset);
  let out = text;
  for (const r of sorted) {
    out = out.slice(0, r.startOffset) + r.text + out.slice(r.endOffset);
  }
  return out;
}

module.exports = {
  checkSyntaxAndKeywords,
  applyKeywordReplacements,
  levenshtein,
};
