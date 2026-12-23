// index.js
// Registers Monaco context menu actions for AI Auto Complete and AI Fix Code.

import { registerAction } from "@shared/renderer/monaco/actions.js";
import { runAutoCompleteAction } from "./controller.js";

registerAction({
  id: "ai.autoComplete",
  label: "AI: Auto Complete",
  contextMenuGroupId: "9_ai",
  contextMenuOrder: 1,
  run: (editor) => runAutoCompleteAction({ editor, mode: "auto" }),
});

registerAction({
  id: "ai.fixCode",
  label: "AI: Fix Code",
  contextMenuGroupId: "9_ai",
  contextMenuOrder: 2,
  run: (editor) => runAutoCompleteAction({ editor, mode: "fix" }),
});
