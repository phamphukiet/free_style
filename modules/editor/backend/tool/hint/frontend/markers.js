// markers.js
// Sets Monaco model markers and red highlight decorations for hint diagnostics.

const OWNER = "hint";
const decorationsByEditor = new WeakMap();

export function applyMarkers({ monaco, model, diagnostics = [] }) {
  if (!model || model.isDisposed()) return;

  const markers = diagnostics.map((d) => ({
    code: d.id,
    severity:
      d.severity === "warning"
        ? monaco.MarkerSeverity.Warning
        : monaco.MarkerSeverity.Error,
    message: d.message,
    startLineNumber: d.startLine,
    startColumn: d.startCol,
    endLineNumber: d.endLine,
    endColumn: d.endCol,
  }));

  monaco.editor.setModelMarkers(model, OWNER, markers);

  const redDecorations = diagnostics
    .filter((d) => d.highlight === "red")
    .map((d) => ({
      range: new monaco.Range(d.startLine, d.startCol, d.endLine, d.endCol),
      options: {
        inlineClassName: "hint-unused-red",
        hoverMessage: { value: d.message },
      },
    }));

  for (const editor of monaco.editor.getEditors()) {
    if (editor.getModel() !== model) continue;
    const prev = decorationsByEditor.get(editor) || [];
    const next = editor.deltaDecorations(prev, redDecorations);
    decorationsByEditor.set(editor, next);
  }
}

export function clearMarkers({ monaco, model }) {
  if (!model || model.isDisposed()) return;
  monaco.editor.setModelMarkers(model, OWNER, []);
  for (const editor of monaco.editor.getEditors()) {
    if (editor.getModel() !== model) continue;
    const prev = decorationsByEditor.get(editor) || [];
    if (prev.length) {
      editor.deltaDecorations(prev, []);
      decorationsByEditor.set(editor, []);
    }
  }
}
