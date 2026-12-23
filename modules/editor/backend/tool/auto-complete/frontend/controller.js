// controller.js
// Orchestrates selection classification, context gathering, IPC call, preview, and apply.

import { expandToFullLines, classifySelection } from "./classify.js";
import { resolveTargetRange } from "./range/index.js";
import { collectContext } from "./context.js";
import { applyGenerated, isStale, notifyToast } from "./apply.js";
import { openDiffPreview } from "./preview/preview.js";

const inFlight = new Set();

const ERROR_MESSAGES = {
  NO_PROVIDER: "Please select an AI provider/model in the chat panel first.",
  NO_KEY: "No valid API key configured for the selected provider.",
  QUOTA_EXCEEDED: "API quota exceeded. Please try again later.",
  TIMEOUT: "AI request timed out.",
  BAD_REPLY: "AI response did not contain a valid code block.",
  TOO_LARGE: "Selected block exceeds the 400-line limit.",
  STALE: "File changed while waiting. No edits applied.",
};

async function processRequest({ editor, model, selection, mode }) {
  const language = model.getLanguageId();
  const initial = expandToFullLines({ model, selection });
  const kind = classifySelection({ model, range: initial });
  if (mode === "fix" && kind === "comment") {
    return notifyToast("Please select a code block to fix.");
  }
  const resolved = await resolveTargetRange({
    model,
    range: initial,
    kind,
    language,
  });
  if (!resolved.ok) return notifyToast(resolved.message);

  const range = resolved.range;
  const ctxRes = await collectContext({ model, range, mode, language });
  if (!ctxRes.ok) return notifyToast(ctxRes.message);

  const versionId = model.getVersionId();
  notifyToast("AI: Processing...");
  const reply = await window.api.autoComplete.run({
    mode,
    kind,
    ...ctxRes.context,
  });
  if (!reply?.ok) {
    const code = reply?.error?.code;
    return notifyToast(
      ERROR_MESSAGES[code] || reply?.error?.message || "AI request failed.",
    );
  }
  if (isStale({ model, versionId })) return notifyToast(ERROR_MESSAGES.STALE);

  if (kind === "comment") {
    return applyGenerated({ editor, model, range, kind, code: reply.code, versionId });
  }
  const accepted = await openDiffPreview({
    original: ctxRes.context.targetCode,
    modified: reply.code,
    language,
  });
  if (accepted) {
    applyGenerated({ editor, model, range, kind, code: reply.code, versionId });
  }
  editor.focus();
}

export async function runAutoCompleteAction({ editor, mode }) {
  const model = editor.getModel();
  const selection = editor.getSelection();
  if (!model || !selection) return;
  const fileKey = model.uri.toString();
  if (inFlight.has(fileKey)) {
    return notifyToast("AI is already processing this file.");
  }
  inFlight.add(fileKey);
  try {
    await processRequest({ editor, model, selection, mode });
  } finally {
    inFlight.delete(fileKey);
  }
}
