// context.js
// Collects target code, surrounding context (with size limits), and Monaco markers.

import { loadMonaco } from "@shared/renderer/monaco/loader.js";

const MAX_LINES = 400;
const MAX_FILE_CHARS = 20000;
const WINDOW_CHARS = 4000;

function sliceBefore({ model, startLine, isLarge }) {
  if (startLine <= 1) return "";
  const full = model.getValueInRange({
    startLineNumber: 1,
    startColumn: 1,
    endLineNumber: startLine - 1,
    endColumn: model.getLineMaxColumn(startLine - 1),
  });
  if (!isLarge || full.length <= WINDOW_CHARS) return full;
  const tail = full.slice(-WINDOW_CHARS);
  const firstNl = tail.indexOf("\n");
  return firstNl >= 0 ? tail.slice(firstNl + 1) : tail;
}

function sliceAfter({ model, endLine, isLarge }) {
  const total = model.getLineCount();
  if (endLine >= total) return "";
  const full = model.getValueInRange({
    startLineNumber: endLine + 1,
    startColumn: 1,
    endLineNumber: total,
    endColumn: model.getLineMaxColumn(total),
  });
  if (!isLarge || full.length <= WINDOW_CHARS) return full;
  const head = full.slice(0, WINDOW_CHARS);
  const lastNl = head.lastIndexOf("\n");
  return lastNl >= 0 ? head.slice(0, lastNl) : head;
}

async function getMarkers({ model, range }) {
  const monaco = await loadMonaco();
  const severityLabel = (s) =>
    s === monaco.MarkerSeverity.Error ? "error" : "warning";
  return monaco.editor
    .getModelMarkers({ resource: model.uri })
    .filter(
      (m) =>
        m.endLineNumber >= range.startLineNumber &&
        m.startLineNumber <= range.endLineNumber,
    )
    .map((m) => ({
      line: m.startLineNumber,
      severity: severityLabel(m.severity),
      message: m.message,
    }));
}

export async function collectContext({ model, range, mode, language }) {
  const lineCount = range.endLineNumber - range.startLineNumber + 1;
  if (lineCount > MAX_LINES) {
    return {
      ok: false,
      code: "TOO_LARGE",
      message: `Selected block exceeds ${MAX_LINES} lines.`,
    };
  }
  const isLarge = model.getValueLength() > MAX_FILE_CHARS;
  const targetCode = model.getValueInRange(range);
  const before = sliceBefore({ model, startLine: range.startLineNumber, isLarge });
  const after = sliceAfter({ model, endLine: range.endLineNumber, isLarge });
  const markers = mode === "fix" ? await getMarkers({ model, range }) : [];
  return {
    ok: true,
    context: { targetCode, before, after, language, markers },
  };
}
