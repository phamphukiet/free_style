// index.js
// Dispatches header range resolution by language (UC-02).

import { findTsRange } from "./ts.js";
import { findIndentRange } from "./indent.js";

const UNSUPPORTED_MSG =
  "Header expansion is not supported for this language. Please select the full block.";
const NOT_FOUND_MSG =
  "Could not determine block end. Please select the full block.";

export async function resolveTargetRange({ model, range, kind, language }) {
  if (kind !== "header") return { ok: true, range };

  let expanded = null;
  if (language === "javascript" || language === "typescript") {
    expanded = await findTsRange({
      model,
      startLine: range.startLineNumber,
      language,
    });
  } else if (language === "python") {
    expanded = findIndentRange({ model, startLine: range.startLineNumber });
  } else {
    return { ok: false, message: UNSUPPORTED_MSG };
  }

  if (!expanded) return { ok: false, message: NOT_FOUND_MSG };
  return { ok: true, range: expanded };
}
