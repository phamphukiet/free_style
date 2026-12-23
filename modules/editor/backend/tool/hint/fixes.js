// fixes.js
// Merges related quick fixes (e.g. an unused variable 'c' and undeclared 'd' in return).

function mergeFixes({
  syntaxFixes = [],
  undefFixes = [],
  unusedFixes = [],
  changeFixes = [],
}) {
  const merged = [...syntaxFixes, ...changeFixes];

  // Pair undeclared-in-return fixes with unused-variable fixes targeting the same variable.
  const unusedByName = new Map();
  for (const f of unusedFixes) {
    const match = f.diagnosticId.match(/^unused:\d+:\d+:(.+)$/);
    if (match) unusedByName.set(match[1], f);
  }

  const pairedUnusedIds = new Set();

  for (const uf of undefFixes) {
    const unusedMatch = uf.targetName ? unusedByName.get(uf.targetName) : null;
    if (unusedMatch) {
      pairedUnusedIds.add(unusedMatch.diagnosticId);
      merged.push({
        diagnosticId: uf.diagnosticId,
        alsoResolves: unusedMatch.diagnosticId,
        title: `Return '${uf.targetName}' (fixes '${uf.targetName}' too)`,
        isPreferred: true,
        edits: uf.edits,
      });
      merged.push({
        diagnosticId: unusedMatch.diagnosticId,
        alsoResolves: uf.diagnosticId,
        title: `Return '${uf.targetName}'`,
        isPreferred: true,
        edits: uf.edits,
      });
    } else {
      merged.push(uf);
    }
  }

  for (const f of unusedFixes) {
    merged.push(f);
  }

  return merged;
}

module.exports = { mergeFixes };
