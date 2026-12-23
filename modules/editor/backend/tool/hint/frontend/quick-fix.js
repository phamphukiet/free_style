// quick-fix.js
// Registers Monaco CodeActionProvider for rule-based quick fixes and Ask AI handoff (UC-05, UC-09).

import { getHintState } from "./watch.js";

const SUPPORTED = ["python", "javascript", "typescript"];

function buildWorkspaceEdit(monaco, model, fix) {
  return {
    edits: (fix.edits || []).map((e) => ({
      resource: model.uri,
      textEdit: {
        range: new monaco.Range(e.startLine, e.startCol, e.endLine, e.endCol),
        text: e.text,
      },
    })),
  };
}

function rangesOverlap(a, b) {
  return (
    a.startLineNumber <= b.endLineNumber &&
    a.endLineNumber >= b.startLineNumber
  );
}

export function registerQuickFixProvider(monaco) {
  const disposables = [];

  const cmdId = "hint.askAiFix";
  const commandDisposable = monaco.editor.registerCommand(
    cmdId,
    (_accessor, args) => {
      const editor = monaco.editor
        .getEditors()
        .find((ed) => ed.getModel()?.uri.toString() === args?.uri);
      if (!editor) return;
      if (args?.range) {
        editor.setSelection(args.range);
      }
      editor.getAction("ai.fixCode")?.run();
    },
  );
  if (commandDisposable) disposables.push(commandDisposable);

  for (const lang of SUPPORTED) {
    const provider = monaco.languages.registerCodeActionProvider(lang, {
      provideCodeActions(model, range, context) {
        const state = getHintState(model.uri.toString());
        if (!state) return { actions: [], dispose() {} };

        const actions = [];
        const hintMarkers = (context.markers || []).filter(
          (m) => m.owner === "hint",
        );

        const matchingDiagnostics = state.diagnostics.filter((d) =>
          rangesOverlap(
            range,
            new monaco.Range(d.startLine, d.startCol, d.endLine, d.endCol),
          ),
        );

        const diagIds = new Set(matchingDiagnostics.map((d) => d.id));
        const seenTitles = new Set();

        for (const fix of state.fixes) {
          if (!diagIds.has(fix.diagnosticId)) continue;
          if (seenTitles.has(fix.title)) continue;
          seenTitles.add(fix.title);

          actions.push({
            title: fix.title,
            kind: "quickfix",
            isPreferred: Boolean(fix.isPreferred),
            diagnostics: hintMarkers,
            edit: buildWorkspaceEdit(monaco, model, fix),
          });
        }

        if (matchingDiagnostics.length > 0) {
          const first = matchingDiagnostics[0];
          actions.push({
            title: "Ask AI: Fix this issue",
            kind: "quickfix",
            diagnostics: hintMarkers,
            command: {
              id: cmdId,
              title: "Ask AI: Fix this issue",
              arguments: [
                {
                  uri: model.uri.toString(),
                  range: new monaco.Range(
                    first.startLine,
                    1,
                    first.endLine,
                    model.getLineMaxColumn(first.endLine),
                  ),
                },
              ],
            },
          });
        }

        return { actions, dispose() {} };
      },
    });
    disposables.push(provider);
  }

  return () => disposables.forEach((d) => d?.dispose?.());
}
