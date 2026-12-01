// guard.js
// Kiểm tra phần "bề mặt" của pack (styles, slots, events, vars) với surface catalog.
// Trả { ok, error } giống checkManifest. Settings/effects do settings/manifest/guard lo.

const { isObject, isText, own } = require("../common/types");
const { ruleError } = require("./css-rules");

const MAX_SLOT_ITEMS = 20;
const first = (items, fn) => items.map(fn).find(Boolean) ?? null;
const declared = ({ table, name }) =>
  own({ object: table, key: name }) !== undefined;

function slotError({ slot, catalog }) {
  const surface = own({ object: catalog, key: slot?.module });
  const label = `${slot?.module}.${slot?.slot}`;
  if (!surface || !declared({ table: surface.slots, name: slot.slot }))
    return `slot "${label}" chưa khai báo trong surface`;
  const { items } = slot;
  if (!Array.isArray(items) || items.length > MAX_SLOT_ITEMS)
    return `slot "${label}": items phải là mảng ≤ ${MAX_SLOT_ITEMS}`;
  const bad = items.find(
    (item) => !isText(item?.label) || !isObject(item.command),
  );
  return bad ? `slot "${label}": mỗi item cần label và command` : null;
}

function eventError({ event, catalog }) {
  const surface = own({ object: catalog, key: event?.module });
  const ok = surface && declared({ table: surface.events, name: event.name });
  return ok
    ? null
    : `event "${event?.module}.${event?.name}" chưa khai báo trong surface`;
}

// Tên biến CSS mà effect css.vars của pack định ghi: phải được 1 module khai báo.
function varError({ name, catalog }) {
  const found = Object.values(catalog).some((surface) =>
    declared({ table: surface.vars, name }),
  );
  return found ? null : `biến "${name}" chưa khai báo trong surface`;
}

const SECTIONS = [
  {
    key: "styles",
    max: 50,
    check: ({ item, ctx }) => ruleError({ rule: item, ...ctx }),
  },
  {
    key: "slots",
    max: 20,
    check: ({ item, ctx }) => slotError({ slot: item, ...ctx }),
  },
  {
    key: "events",
    max: 50,
    check: ({ item, ctx }) => eventError({ event: item, ...ctx }),
  },
  {
    key: "vars",
    max: 50,
    check: ({ item, ctx }) => varError({ name: item, ...ctx }),
  },
];

function sectionError({ section, pack, ctx }) {
  const items = pack[section.key] ?? [];
  if (!Array.isArray(items)) return `${section.key} phải là mảng`;
  if (items.length > section.max)
    return `${section.key} tối đa ${section.max} mục`;
  return first(items, (item) => section.check({ item, ctx }));
}

/** @param {{ pack: object, catalog: object, resolveAsset: Function }} args */
function checkPack({ pack, catalog, resolveAsset }) {
  if (!isObject(pack)) return { ok: false, error: "pack phải là object" };
  const ctx = { catalog, resolveAsset };
  const error = first(SECTIONS, (section) =>
    sectionError({ section, pack, ctx }),
  );
  return error ? { ok: false, error } : { ok: true };
}

module.exports = { checkPack };
