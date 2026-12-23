// ipc.js
// IPC handlers for hint:analyze, hint:suggest, and hint:snapshot.

const { ipcMain } = require("electron");
const { createLog } = require("../../../../../shared/log");
const { parseCode } = require("./parser");
const { buildScopeTable } = require("./scope");
const { checkSyntaxAndKeywords, applyKeywordReplacements } = require("./rules/syntax");
const { checkUndefinedNames } = require("./rules/undefined-name");
const { checkUnusedVariables } = require("./rules/unused-variable");
const { mergeFixes } = require("./fixes");
const { suggestReturnValue } = require("./suggest/return-value");
const { suggestDeclareVariable } = require("./suggest/declare");
const {
  updateSnapshot,
  checkFunctionChanges,
} = require("./suggest/change");

const log = createLog({ filename: __filename });

async function analyzeFile(payload) {
  const { path: filePath = "", text = "", languageId = "", version = 0 } = payload || {};
  const parsed = await parseCode({ text, languageId });
  if (!parsed.ok) {
    if (parsed.reason !== "UNSUPPORTED_LANGUAGE") {
      console.warn(`[hint] analyze skipped: ${parsed.reason}`, parsed.error || "");
    }
    return { version, diagnostics: [], fixes: [] };
  }

  const syntaxResult = checkSyntaxAndKeywords({
    tree: parsed.tree,
    text,
    languageId,
  });

  let activeTree = parsed.tree;
  let activeText = text;
  if (syntaxResult.keywordReplacements.length > 0) {
    activeText = applyKeywordReplacements({
      text,
      replacements: syntaxResult.keywordReplacements,
    });
    const reparsed = await parseCode({ text: activeText, languageId });
    if (reparsed.ok) {
      activeTree = reparsed.tree;
    }
  }

  const scopeTable = buildScopeTable({ tree: activeTree, languageId });
  const errorLines = syntaxResult.errorFunctionRanges;

  const undefResult = checkUndefinedNames({
    scopeTable,
    languageId,
    skipRanges: errorLines,
  });

  const unusedResult = checkUnusedVariables({
    scopeTable,
    languageId,
    skipRanges: errorLines,
  });

  const changeResult = checkFunctionChanges({
    filePath,
    scopeTable,
    text: activeText,
    languageId,
  });

  const diagnostics = [
    ...syntaxResult.diagnostics,
    ...undefResult.diagnostics,
    ...unusedResult.diagnostics,
    ...changeResult.diagnostics,
  ];

  const fixes = mergeFixes({
    syntaxFixes: syntaxResult.fixes,
    undefFixes: undefResult.fixes,
    unusedFixes: unusedResult.fixes,
    changeFixes: changeResult.fixes,
    scopeTable,
    text,
  });

  return { version, diagnostics, fixes };
}

async function suggestAtCursor(payload) {
  const { text = "", position = {}, languageId = "" } = payload || {};
  const parsed = await parseCode({ text, languageId });
  if (!parsed.ok) return { items: [] };

  const scopeTable = buildScopeTable({ tree: parsed.tree, languageId });
  const returnItems = suggestReturnValue({
    text,
    position,
    languageId,
    scopeTable,
  });
  const declareItems = suggestDeclareVariable({
    text,
    position,
    languageId,
    scopeTable,
  });

  return { items: [...returnItems, ...declareItems] };
}

function handleSnapshot(payload) {
  return updateSnapshot(payload || {});
}

function registerHintIpc() {
  ipcMain.handle("hint:analyze", (_, payload) =>
    log.say({
      task: "HintAnalyze",
      message: `lang=${payload?.languageId} v=${payload?.version}`,
      run: () => analyzeFile(payload),
      fallback: { version: payload?.version ?? 0, diagnostics: [], fixes: [] },
    }),
  );

  ipcMain.handle("hint:suggest", (_, payload) =>
    log.say({
      task: "HintSuggest",
      message: `lang=${payload?.languageId} line=${payload?.position?.lineNumber}`,
      run: () => suggestAtCursor(payload),
      fallback: { items: [] },
    }),
  );

  ipcMain.handle("hint:snapshot", (_, payload) =>
    log.say({
      task: "HintSnapshot",
      message: `action=${payload?.action} line=${payload?.lineNumber}`,
      run: () => handleSnapshot(payload),
      fallback: { ok: false },
    }),
  );
}

module.exports = { registerHintIpc, analyzeFile, suggestAtCursor };
