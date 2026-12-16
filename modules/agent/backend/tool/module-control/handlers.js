// handlers.js
// Agent actions chat can run. Keys come from the "keys" service (api module); absent = no keys.

const {
  getService,
} = require("../../../../../shared/core/capability-registry.js");
const defaultStore = require("../../agent/store");

const NO_KEYS = Object.freeze({ list: () => [] });
const same = (a, b) =>
  String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const labelOf = (k) => `${k.providerId} · ${k.name}`;
const keyFields = (k) => ({
  providerId: k.providerId,
  keyId: k.keyId,
  model: "",
});
const randomOf = (list) => list[Math.floor(Math.random() * list.length)];
const keysOf = () =>
  getService({ id: "keys", needs: ["list"], fallback: NO_KEYS }).list();

function needKeys(keys) {
  if (keys.length === 0)
    throw new Error("No API key available. Add one first.");
  return keys;
}

function findKey({ keys, name }) {
  const hit = keys.find((k) => same(k.name, name) || same(labelOf(k), name));
  if (!hit) throw new Error(`No key named "${name}"`);
  return hit;
}

function otherKey({ keys, agent }) {
  const pool = keys.filter(
    (k) => !(k.providerId === agent.providerId && k.keyId === agent.keyId),
  );
  if (pool.length === 0) throw new Error("No other key to switch to");
  return randomOf(pool);
}

const FIELDS = {
  name: ({ value }) => ({ name: String(value) }),
  key: ({ value, keys, agent }) =>
    keyFields(
      same(value, "random")
        ? otherKey({ keys, agent })
        : findKey({ keys, name: value }),
    ),
};

function patchOf({ changes, keys, agent }) {
  return Object.assign(
    {},
    ...changes.map(([field, value]) => {
      if (!Object.hasOwn(FIELDS, field))
        throw new Error(`Unknown field "${field}"`);
      return FIELDS[field]({ value, keys, agent });
    }),
  );
}

/** @param {{ store?: object, listKeys?: () => object[] }} deps */
function createHandlers({ store = defaultStore, listKeys = keysOf } = {}) {
  const needAgent = (id) => {
    const agent = store.get({ id });
    if (!agent) throw new Error(`Agent "${id}" not found`);
    return agent;
  };
  const describe = (agent, keys) => {
    const key = keys.find(
      (k) => k.providerId === agent.providerId && k.keyId === agent.keyId,
    );
    return `${agent.name} · ${key ? labelOf(key) : "no key"} · ${agent.model || "default model"}`;
  };

  return {
    create({ name, key }) {
      const keys = needKeys(listKeys());
      const picked = key ? findKey({ keys, name: key }) : keys[0];
      const saved = store.save({ agent: { name, ...keyFields(picked) } });
      return `Created agent: ${describe(saved, keys)}`;
    },
    update({ id, changes }) {
      const keys = listKeys();
      const agent = needAgent(id);
      const patch = patchOf({ changes, keys, agent });
      return `Updated agent: ${describe(store.save({ agent: { id, ...patch } }), keys)}`;
    },
    remove({ id }) {
      const agent = needAgent(id);
      if (!store.remove({ id }))
        throw new Error(`Cannot remove "${agent.name}"`);
      return `Removed agent "${agent.name}"`;
    },
    read({ id }) {
      const keys = listKeys();
      const rows = id ? [needAgent(id)] : store.list();
      return rows.map((a) => describe(a, keys)).join("\n") || "No agents.";
    },
  };
}

module.exports = { createHandlers };