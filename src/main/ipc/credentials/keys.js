// keys.js
// Key operations on the credentials store, shared by chat tools. Values never leave this file unmasked.

const crypto = require("crypto");
const {
  loadCredentialsSync,
  saveCredentialsSync,
  encrypt,
  decryptSafe,
} = require("./storage");
const { normalizeToKeysFormat } = require("./save");

const MASK_EDGE = 4;

function listKeys() {
  return Object.entries(loadCredentialsSync()).flatMap(
    ([providerId, service]) =>
      (service.keys ?? []).map((k) => ({
        providerId,
        keyId: k.id,
        name: k.name,
      })),
  );
}

function change({ providerId, mutate }) {
  const data = loadCredentialsSync();
  const service = normalizeToKeysFormat(data[providerId] ?? { keys: [] });
  data[providerId] = { ...service, keys: mutate(service.keys) };
  saveCredentialsSync(data);
}

const addKey = ({ providerId, name, value }) =>
  change({
    providerId,
    mutate: (keys) => [
      ...keys,
      { id: crypto.randomUUID(), name, ...encrypt(value) },
    ],
  });

const renameKey = ({ providerId, keyId, name }) =>
  change({
    providerId,
    mutate: (keys) => keys.map((k) => (k.id === keyId ? { ...k, name } : k)),
  });

const removeKey = ({ providerId, keyId }) =>
  change({ providerId, mutate: (keys) => keys.filter((k) => k.id !== keyId) });

async function maskedValue({ providerId, keyId }) {
  const entry = (loadCredentialsSync()[providerId]?.keys ?? []).find(
    (k) => k.id === keyId,
  );
  const value = entry ? await decryptSafe(entry) : null;
  if (!value) return "(unreadable)";
  return `${value.slice(0, MASK_EDGE)}…${value.slice(-MASK_EDGE)}`;
}

module.exports = { listKeys, addKey, renameKey, removeKey, maskedValue };
