// present.js
// Every user-facing string and button of the command layer (English).

const { askOption } = require("./deps");
const NO_ID = "no";
const YES = askOption({ id: "yes", label: "Yes" });
const NO = askOption({ id: NO_ID, label: "No" });
const CANCEL = askOption({ id: NO_ID, label: "Cancel" });
const YES_NO = [YES, NO];
const CREATE_OPTIONS = [
  askOption({ id: "yes", label: "Create extension" }),
  CANCEL,
];

const summarize = (args = {}) => {
  const parts = Object.entries(args).map(([key, value]) => {
    const text = String(value).replace(/\s+/g, " ");
    return text.length > 40
      ? `${key}=<${text.length} chars>`
      : `${key}=${text}`;
  });
  return parts.length > 0 ? ` (${parts.join(", ")})` : "";
};

module.exports = {
  NO_ID,
  YES_NO,
  CANCEL,
  CREATE_OPTIONS,
  pick: ({ entity }) => `No ${entity} matches that. Pick one:`,
  done: ({ def, args }) => `Done: ${def.label}${summarize(args)}`,
  failed: ({ def, message }) => `Could not run "${def.label}": ${message}`,
  created: ({ result }) =>
    `Extension "${result?.id ?? ""}" was created and is OFF. Review its code, then switch it on in Settings > Extension.`,
  confirm: ({ def, args }) =>
    `"${def.label}" is a risky action${summarize(args)}. Run it?`,
  choice: ({ entity }) =>
    `"${entity.label}" accepts only these values. Pick one:`,
  offerCreate: () =>
    "No existing feature does that. Create an extension for it?",
  cancelled: () => "Cancelled.",
  noMatch: ({ entity }) => `No ${entity} matches that. Which one do you mean?`,
  instead: ({ def }) => `"${def.label}" did not fit. Pick another way:`,
};
