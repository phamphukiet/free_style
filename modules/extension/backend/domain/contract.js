// contract.js
// What an extension may declare besides settings: commands and event subscriptions.
// Validates the plain data the worker reports. Throws a message shown on the ext row.

const { isObject } = require("../../../../shared/common/types");

const NAME = /^[A-Za-z][A-Za-z0-9-]*$/;
const EVENT = /^[a-z][a-z0-9-]*\.[A-Za-z][A-Za-z0-9-]*$/;
const TYPES = ["string", "number", "boolean"];
const MAX_ITEMS = 20;

const fail = (reason) => {
  throw new Error(reason);
};

function toArg({ command, key, spec }) {
  const item = typeof spec === "string" ? { type: spec } : spec;
  if (!isObject(item) || !TYPES.includes(item.type))
    fail(
      `command "${command}": arg "${key}" must be string, number or boolean`,
    );
  return {
    type: item.type,
    ...(item.optional && { optional: true }),
    ...(item.many && { many: true }),
  };
}

function toCommand({ name, meta }) {
  if (!NAME.test(name)) fail(`command name "${name}" is invalid`);
  const m = isObject(meta) ? meta : {};
  const args = isObject(m.args) ? m.args : {};
  return {
    label: typeof m.label === "string" && m.label.trim() ? m.label : name,
    aliases: Array.isArray(m.aliases)
      ? m.aliases.filter((a) => typeof a === "string")
      : [],
    danger: Boolean(m.danger),
    args: Object.fromEntries(
      Object.entries(args).map(([key, spec]) => [
        key,
        toArg({ command: name, key, spec }),
      ]),
    ),
  };
}

function normalizeCommands(raw) {
  const entries = Object.entries(isObject(raw) ? raw : {});
  if (entries.length > MAX_ITEMS) fail(`at most ${MAX_ITEMS} commands`);
  return Object.fromEntries(
    entries.map(([name, meta]) => [name, toCommand({ name, meta })]),
  );
}

function normalizeEvents(raw) {
  const names = Array.isArray(raw) ? raw : [];
  if (names.length > MAX_ITEMS) fail(`at most ${MAX_ITEMS} events`);
  const bad = names.find((name) => !EVENT.test(name));
  if (bad !== undefined) fail(`event "${bad}" must look like module.name`);
  return names;
}

/** @param {{ commands?: object, events?: string[] }} info */
const normalizeContract = ({ commands, events }) => ({
  commands: normalizeCommands(commands),
  events: normalizeEvents(events),
});

module.exports = { normalizeContract };
