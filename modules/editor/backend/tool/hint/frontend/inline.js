// inline.js
// Registers Monaco InlineCompletionsProvider for ghost-text variable suggestions (UC-06, UC-07).

const SUPPORTED = ["python", "javascript", "typescript"];

function shouldSuggest(model, position) {
  const line = model.getLineContent(position.lineNumber);
  const before = line.slice(0, position.column - 1);
  if (/\breturn\s+[A-Za-z_0-9]*$/.test(before)) return true;
  if (/[A-Za-z_][A-Za-z0-9_]*$/.test(before)) return true;
  return false;
}

export function registerInlineSuggestProvider(monaco) {
  const disposables = [];

  for (const lang of SUPPORTED) {
    const provider = monaco.languages.registerInlineCompletionsProvider(lang, {
      async provideInlineCompletions(model, position, _context, token) {
        if (!window.api?.hint?.suggest) return { items: [] };
        if (!shouldSuggest(model, position)) return { items: [] };

        const res = await window.api.hint.suggest({
          text: model.getValue(),
          position: {
            lineNumber: position.lineNumber,
            column: position.column,
          },
          languageId: model.getLanguageId(),
        });
        if (token.isCancellationRequested || !res?.items?.length) {
          return { items: [] };
        }

        return {
          items: res.items.map((item) => ({
            insertText: item.insertText,
            range: new monaco.Range(
              item.range.startLine,
              item.range.startCol,
              item.range.endLine,
              item.range.endCol,
            ),
          })),
        };
      },
      freeInlineCompletions() {},
    });
    disposables.push(provider);
  }

  return () => disposables.forEach((d) => d?.dispose?.());
}
