// fence.js
// Fenced block reader. The closing fence must be at least as long as the opening one,
// so a file containing ``` can be wrapped in a longer fence.

const OPEN = /^\s{0,3}(`{3,}|~{3,})(.*)$/;

const closes = (line, mark) => {
  const t = line.trim();
  return t.length >= mark.length && t === mark[0].repeat(t.length);
};

/** @returns {{ body: string, next: number } | null} */
function readFence(lines, i) {
  const open = OPEN.exec(lines[i] ?? "");
  if (!open) return null;
  const body = [];
  let j = i + 1;
  while (j < lines.length && !closes(lines[j], open[1])) body.push(lines[j++]);
  return { body: body.join("\n"), next: j + 1 };
}

// "a.js" "my file.js" b.js -> ["a.js", "my file.js", "b.js"]
const splitArgs = (text) =>
  [...String(text).matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);

module.exports = { readFence, splitArgs };
