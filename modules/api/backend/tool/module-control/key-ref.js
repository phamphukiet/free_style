// key-ref.js
// Key naming shared by the entity and the handlers: ref = "<provider>:<keyId>".

const labelOf = (k) => `${k.providerId} · ${k.name}`;
const refOf = (k) => `${k.providerId}:${k.keyId}`;
const parseRef = (ref) => {
  const [providerId, keyId] = String(ref).split(":");
  return { providerId, keyId };
};
const same = (a, b) =>
  String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

module.exports = { labelOf, refOf, parseRef, same };
