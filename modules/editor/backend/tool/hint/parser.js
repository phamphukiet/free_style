// parser.js
// Loads web-tree-sitter and pinned WASM grammars, parses source code into syntax trees.

const path = require("path");
const fs = require("fs");

const MAX_LINES = 5000;

const WASM_MAP = {
  python: "tree-sitter-python.wasm",
  javascript: "tree-sitter-javascript.wasm",
  typescript: "tree-sitter-typescript.wasm",
};

let initPromise = null;
let ParserClass = null;
let parserInstance = null;
const languageCache = new Map();

function resolveWasmDir() {
  try {
    const pkgPath = require.resolve("tree-sitter-wasms/package.json");
    return path.join(path.dirname(pkgPath), "out");
  } catch {
    return null;
  }
}

async function ensureParser() {
  if (parserInstance) return { ok: true, parser: parserInstance, Parser: ParserClass };
  if (!initPromise) {
    initPromise = (async () => {
      const mod = require("web-tree-sitter");
      const Parser = mod.Parser || mod;
      await Parser.init();
      ParserClass = Parser;
      parserInstance = new Parser();
      return { ok: true, parser: parserInstance, Parser: ParserClass };
    })().catch((err) => {
      initPromise = null;
      return { ok: false, reason: "PARSER_UNAVAILABLE", error: err.message };
    });
  }
  return initPromise;
}

async function loadLanguage(languageId) {
  const wasmName = WASM_MAP[languageId];
  if (!wasmName) return null;
  if (languageCache.has(languageId)) return languageCache.get(languageId);

  const wasmDir = resolveWasmDir();
  if (!wasmDir) return null;
  const wasmPath = path.join(wasmDir, wasmName);
  if (!fs.existsSync(wasmPath)) return null;

  const ready = await ensureParser();
  if (!ready.ok) return null;

  const Language = ready.Parser.Language || require("web-tree-sitter").Language;
  const lang = await Language.load(wasmPath);
  languageCache.set(languageId, lang);
  return lang;
}

function isSupportedLanguage(languageId) {
  return Boolean(WASM_MAP[languageId]);
}

function exceedsLineLimit(text) {
  if (typeof text !== "string") return true;
  let lines = 1;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      lines++;
      if (lines > MAX_LINES) return true;
    }
  }
  return false;
}

async function parseCode({ text, languageId }) {
  if (!isSupportedLanguage(languageId)) {
    return { ok: false, reason: "UNSUPPORTED_LANGUAGE" };
  }
  if (exceedsLineLimit(text)) {
    return { ok: false, reason: "TOO_LARGE" };
  }
  const ready = await ensureParser();
  if (!ready.ok) return ready;

  const lang = await loadLanguage(languageId);
  if (!lang) return { ok: false, reason: "GRAMMAR_UNAVAILABLE" };

  ready.parser.setLanguage(lang);
  const tree = ready.parser.parse(text);
  return { ok: true, tree, languageId, text };
}

module.exports = {
  MAX_LINES,
  isSupportedLanguage,
  exceedsLineLimit,
  parseCode,
};
