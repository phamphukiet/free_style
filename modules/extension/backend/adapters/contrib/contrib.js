// contrib.js
// What a running extension adds to the app: its commands (on the bus) and its
// event subscriptions. One port for lifecycle.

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
    emit({ module: moduleId, name, detail }) {
      const key = `${moduleId}.${name}`;
      subs.forEach((names, id) => {
        if (names.has(key) && runner.isRunning({ id }))
          runner.deliver({ id, name: key, detail });
      });
    },
  };
}

module.exports = { createContrib };