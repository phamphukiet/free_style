// watch.js
// Debounces editor edits (500ms), discards stale results, and tracks function snapshots.

import { applyMarkers, clearMarkers } from "./markers.js";

const DEBOUNCE_MS = 500;
const SUPPORTED = new Set(["python", "javascript", "typescript"]);

// uriString -> { version, diagnostics, fixes }
const hintState = new Map();
const timers = new Map();

export function getHintState(uri) {
  return hintState.get(uri) || null;
}

async function runAnalyze({ monaco, model }) {
  if (!model || model.isDisposed()) return;
  if (!window.api?.hint?.analyze) return;

  const languageId = model.getLanguageId();
  if (!SUPPORTED.has(languageId)) {
    clearMarkers({ monaco, model });
    hintState.delete(model.uri.toString());
    return;
  }

  const version = model.getVersionId();
  const uri = model.uri.toString();
  const res = await window.api.hint.analyze({
    path: uri,
    text: model.getValue(),
    languageId,
    version,
  });

  if (!model || model.isDisposed() || model.getVersionId() !== version) {
    return;
  }

  const diagnostics = res?.diagnostics || [];
  const fixes = res?.fixes || [];
  hintState.set(uri, { version, diagnostics, fixes });
  applyMarkers({ monaco, model, diagnostics });
}

function scheduleAnalyze({ monaco, model }) {
  const uri = model.uri.toString();
  clearTimeout(timers.get(uri));
  timers.set(
    uri,
    setTimeout(() => {
      timers.delete(uri);
      runAnalyze({ monaco, model });
    }, DEBOUNCE_MS),
  );
}

export function startHintWatcher(monaco) {
  const attachModel = (model) => {
    const uri = model.uri.toString();
    scheduleAnalyze({ monaco, model });

    const sub = model.onDidChangeContent(() => {
      scheduleAnalyze({ monaco, model });
    });
    const langSub = model.onDidChangeLanguage(() => {
      scheduleAnalyze({ monaco, model });
    });
    const disposeSub = model.onWillDispose(() => {
      clearTimeout(timers.get(uri));
      timers.delete(uri);
      hintState.delete(uri);
      window.api?.hint?.snapshot?.({ action: "clear", filePath: uri });
      sub.dispose();
      langSub.dispose();
      disposeSub.dispose();
    });
  };

  monaco.editor.getModels().forEach(attachModel);
  const modelCreated = monaco.editor.onDidCreateModel(attachModel);

  const editorCreated = monaco.editor.onDidCreateEditor((editor) => {
    let lastLine = 0;
    const cursorSub = editor.onDidChangeCursorPosition((e) => {
      const model = editor.getModel();
      if (!model || !SUPPORTED.has(model.getLanguageId())) return;
      const line = e.position.lineNumber;
      if (line === lastLine) return;
      const uri = model.uri.toString();
      const text = model.getValue();
      const languageId = model.getLanguageId();

      if (lastLine > 0) {
        window.api?.hint?.snapshot?.({
          action: "leave",
          filePath: uri,
          lineNumber: lastLine,
          text,
          languageId,
        });
      }
      lastLine = line;
      window.api?.hint?.snapshot?.({
        action: "enter",
        filePath: uri,
        lineNumber: line,
        text,
        languageId,
      });
    });
    editor.onDidDispose(() => cursorSub.dispose());
  });

  return () => {
    modelCreated.dispose();
    editorCreated.dispose();
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
  };
}
