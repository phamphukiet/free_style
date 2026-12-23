// prompt.js
// Builds system and user prompts for generate (comment), complete, and fix modes.

const SYSTEM_BASE = [
  "You are an expert code assistant inside an IDE.",
  "Return ONLY a single fenced markdown code block containing the resulting code.",
  "Do not include explanations, prose, or multiple code blocks.",
].join(" ");

const TASK_INSTRUCTIONS = {
  generate:
    "Generate clean, idiomatic code implementing what the comment describes. Return only the new code to insert below the comment (do not repeat the comment).",
  complete:
    "Complete or finish the target code block cleanly, preserving its signature and style. Return the full completed target block.",
  fix:
    "Fix all bugs and diagnostics in the target code block while preserving its intent and interface. Return the full fixed target block.",
};

function formatMarkers(markers = []) {
  if (!markers.length) return "";
  const lines = markers.map(
    (m) => `- Line ${m.line} [${m.severity}]: ${m.message}`,
  );
  return `\nDiagnostics:\n${lines.join("\n")}\n`;
}

function resolveTask({ mode, kind }) {
  if (mode === "fix") return "fix";
  return kind === "comment" ? "generate" : "complete";
}

function buildPrompt({
  mode,
  kind,
  targetCode,
  before = "",
  after = "",
  language = "plaintext",
  markers = [],
}) {
  const task = resolveTask({ mode, kind });
  const parts = [
    `Language: ${language}`,
    `Task: ${TASK_INSTRUCTIONS[task]}`,
  ];
  if (before) parts.push(`Context before:\n\`\`\`${language}\n${before}\n\`\`\``);
  parts.push(`Target:\n\`\`\`${language}\n${targetCode}\n\`\`\``);
  if (mode === "fix") parts.push(formatMarkers(markers));
  if (after) parts.push(`Context after:\n\`\`\`${language}\n${after}\n\`\`\``);
  return { system: SYSTEM_BASE, message: parts.join("\n\n") };
}

module.exports = { buildPrompt };
