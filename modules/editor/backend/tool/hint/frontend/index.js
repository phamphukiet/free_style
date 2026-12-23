// index.js
// Registers code hinting watcher, quick fixes, and inline ghost-text suggestions.

import { loadMonaco } from "@shared/renderer/monaco/loader.js";
import { startHintWatcher } from "./watch.js";
import { registerQuickFixProvider } from "./quick-fix.js";
import { registerInlineSuggestProvider } from "./inline.js";
import "./hint.css";

loadMonaco().then((monaco) => {
  startHintWatcher(monaco);
  registerQuickFixProvider(monaco);
  registerInlineSuggestProvider(monaco);
});
