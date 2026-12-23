// apply.js
// Checks versionId staleness, aligns indentation, and applies edits via Monaco undo stack.

export function notifyToast(message) {
  window.dispatchEvent(new CustomEvent("workbench:toast", { detail: { message } }));
}

export function isStale({ model, versionId }) {
  return !model || model.isDisposed() || model.getVersionId() !== versionId;
}

function alignIndent({ code, baseIndent }) {
  if (!baseIndent) return code;
  const lines = code.split(/\r?\n/);
  const firstNonEmpty = lines.find((l) => l.trim().length > 0);
  if (!firstNonEmpty || /^\s+/.test(firstNonEmpty)) return code;
  return lines.map((l) => (l.trim().length ? `${baseIndent}${l}` : l)).join("\n");
}

export function applyGenerated({ editor, model, range, kind, code, versionId }) {
  if (isStale({ model, versionId })) {
    notifyToast("File changed while waiting. No edits applied.");
    return false;
  }
  const firstLine = model.getLineContent(range.startLineNumber);
  const baseIndent = firstLine.match(/^(\s*)/)[1];
  const aligned = alignIndent({ code, baseIndent });

  const editRange =
    kind === "comment"
      ? {
          startLineNumber: range.endLineNumber,
          startColumn: range.endColumn,
          endLineNumber: range.endLineNumber,
          endColumn: range.endColumn,
        }
      : range;
  const text = kind === "comment" ? `\n${aligned}` : aligned;

  editor.pushUndoStop();
  editor.executeEdits("auto-complete", [
    { range: editRange, text, forceMoveMarkers: true },
  ]);
  editor.pushUndoStop();
  return true;
}
