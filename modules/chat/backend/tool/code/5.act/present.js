// present.js
// Every user-facing string of this tool (English).

const { askOption } = require("../deps");

const NO_ID = "no";
const YES_NO = [
  askOption({ id: "yes", label: "Yes" }),
  askOption({ id: NO_ID, label: "No" }),
];

const labelOf = (item) => `@${item.op} ${item.rel}`;

function report({ done, failed, skipped }) {
  const lines = [failed ? "Stopped on an error:" : "Done:"];
  lines.push(...done.map((line) => `- ${line}`));
  if (failed) lines.push(`- FAILED ${failed.label}: ${failed.message}`);
  if (skipped.length > 0)
    lines.push("Not run:", ...skipped.map((l) => `- ${l}`));
  return lines.join("\n");
}

module.exports = {
  NO_ID,
  YES_NO,
  labelOf,
  report,
  noWorkspace: () => "Open a folder first, then ask again.",
  cancelled: () => "Cancelled.",
  emptyReply: () => "The agent returned an empty reply.",
  needMoreReading: () =>
    "This needs another read step but the round limit is reached. Ask again with a narrower request.",
  planFailed: (error) => `Nothing was changed: ${error}`,
  confirm: ({ items }) =>
    `Run this plan?\n${items.map((item) => `- ${labelOf(item)}`).join("\n")}`,
  readResults: (blocks) => `Read results:\n${blocks}`,
  skippedWrites: () =>
    "Write actions in the same reply were skipped because you had not seen the file contents. Repeat them now if still needed.",
};
