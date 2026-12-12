// detail.js
// Candidate.detail = current content of an item (e.g. extension code).
// Fill prompts show it so the agent edits the item instead of rewriting it.

const MAX_CHARS = 4000;

const cut = (text, max) =>
  text.length > max ? `${text.slice(0, max)}\n...(truncated)` : text;

/** @param {{ candidates: object[], max?: number }} args */
function detailBlocks({ candidates, max = MAX_CHARS }) {
  return candidates
    .filter((c) => c.detail)
    .flatMap((c) => [
      `Current content of ${c.entity ?? c.type} "${c.label}" (start from it, change only what was asked, never rewrite from scratch):`,
      "```",
      cut(String(c.detail), max),
      "```",
    ]);
}

module.exports = { detailBlocks, MAX_CHARS };
