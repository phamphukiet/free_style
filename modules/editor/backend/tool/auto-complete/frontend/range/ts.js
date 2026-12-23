// ts.js
// Resolves full function/class range for JS/TS headers via Monaco's TS worker getNavigationTree.

import { loadMonaco } from "@shared/renderer/monaco/loader.js";

function findBestNode({ node, model, startLine, best = null }) {
  if (!node) return best;
  let currentBest = best;
  for (const span of node.spans || []) {
    const startPos = model.getPositionAt(span.start);
    const endPos = model.getPositionAt(span.start + span.length);
    if (startPos.lineNumber === startLine && endPos.lineNumber >= startLine) {
      const len = endPos.lineNumber - startPos.lineNumber;
      const bestLen = currentBest
        ? currentBest.endLineNumber - currentBest.startLineNumber
        : Infinity;
      if (len < bestLen && node.kind !== "script" && node.kind !== "module") {
        currentBest = {
          startLineNumber: startPos.lineNumber,
          startColumn: 1,
          endLineNumber: endPos.lineNumber,
          endColumn: model.getLineMaxColumn(endPos.lineNumber),
        };
      }
    }
  }
  for (const child of node.childItems || []) {
    currentBest = findBestNode({ node: child, model, startLine, best: currentBest });
  }
  return currentBest;
}

export async function findTsRange({ model, startLine, language }) {
  try {
    const monaco = await loadMonaco();
    const ts = monaco.languages.typescript;
    const getWorker =
      language === "typescript" ? ts.getTypeScriptWorker : ts.getJavaScriptWorker;
    const workerFactory = await getWorker();
    const client = await workerFactory(model.uri);
    const tree = await client.getNavigationTree(model.uri.toString());
    return findBestNode({ node: tree, model, startLine });
  } catch {
    return null;
  }
}
