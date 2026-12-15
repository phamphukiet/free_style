// fs-sync.js
// Files changed on disk by chat: reload open models, then tell the tree to refresh.

import { forEachEntry, reloadModel } from "./model-store.js";
import { normalize } from "../ed-siderbar/fs-actions.js";

function handleChanged({ paths = [] }) {
  const changed = new Set(paths.map(normalize));
  forEachEntry(
    (entry, path) => changed.has(normalize(path)) && reloadModel(path),
  );
  window.dispatchEvent(new CustomEvent("ed:fs-changed"));
}

window.api?.editor?.onFsChanged(handleChanged);
