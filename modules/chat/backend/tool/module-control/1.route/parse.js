// parse.js
// Agent text -> Route. Anything unparseable is a plain answer, never an error.

const { routeChat, routeAsk, routeNone, routeCommand } = require("../deps");

const PREFIX = /^(CHAT|ASK):\s*([\s\S]*)$/i;
const MAKERS = {
  CHAT: (body) => routeChat({ content: body }),
  ASK: (body) => routeAsk({ question: body }),
};

const unfence = (text) =>
  text.replace(/^```[\w-]*\s*/, "").replace(/\s*```$/, "");

const toDoubleQuotes = (text) => text.replace(/'([^'\\]*)'/g, '"$1"');

const readJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

function parseList(text) {
  const list = readJson(text) ?? readJson(toDoubleQuotes(text));
  const ok =
    Array.isArray(list) &&
    list.length >= 2 &&
    list.every((x) => typeof x === "string");
  return ok
    ? routeCommand({ module: list[0], action: list[1], target: list[2] ?? "" })
    : null;
}

function parseReply(raw) {
  const text = String(raw ?? "").trim();
  if (/^NONE\b/i.test(text)) return routeNone();
  const prefixed = PREFIX.exec(text);
  if (prefixed) return MAKERS[prefixed[1].toUpperCase()](prefixed[2].trim());
  return parseList(unfence(text)) ?? routeChat({ content: text });
}

module.exports = { parseReply };
