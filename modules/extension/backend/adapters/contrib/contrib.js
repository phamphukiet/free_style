// contrib.js
// What a running extension adds to the app: its commands (on the bus) and its
// event subscriptions. One port for lifecycle.
const { keyOf } = require("../../domain/app-events");

const toDef = ({ id, name, meta, runner }) => ({
  label: meta.label,
  aliases: meta.aliases,
  danger: meta.danger,
  args: meta.args,
  runIn: "main",
  run: (args) => runner.invoke({ id, name, args }),
});

/** @param {{ commandBus: object, runner: object }} deps */
function createContrib({ commandBus, runner }) {
  const subs = new Map(); // id -> Set<"module.event">
const targetsOf = ({ key }) =>
  [...subs]
    .filter(([id, names]) => names.has(key) && runner.isRunning({ id }))
    .map(([id]) => id);
  return {
    publish({ id, info }) {
      const defs = Object.fromEntries(
        Object.entries(info?.commands ?? {}).map(([name, meta]) => [
          name,
          toDef({ id, name, meta, runner }),
        ]),
      );
      commandBus.publish({ module: id, defs });
      subs.set(id, new Set(info?.events ?? []));
    },
    retract({ id }) {
      commandBus.retract({ module: id });
      subs.delete(id);
    },
    // Only extensions that declared this event receive it.
    emit(event) {
      const key = keyOf(event);
      targetsOf({ key }).forEach((id) =>
        runner.deliver({ id, name: key, detail: event.detail }),
      );
    },
    wants: (event) => targetsOf({ key: keyOf(event) }).length > 0,
  };
}

module.exports = { createContrib };