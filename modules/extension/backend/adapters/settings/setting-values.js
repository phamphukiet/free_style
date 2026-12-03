// setting-values.js
// Giá trị setting của ext lưu ở namespace "settings" (tầng global), cùng store với engine của Settings:
// đổi giá trị là engine tự phát effect. Mở store LAZY vì module settings mở namespace này bằng scopes riêng.

const keyOf = ({ extId, id }) => id.slice(extId.length + 1);
const NO_SHORTHANDS = { sets: null, packs: [] };

/** @param {{ getService: Function, openStore: () => object }} deps */
function createSettingValues({ getService, openStore }) {
  let store = null;
  const db = () => (store ??= openStore());

  return {
    read: ({ extId, definitions }) => {
      const saved = db().entries({ scope: "global" });
      return Object.fromEntries(
        definitions.map((def) => [
          keyOf({ extId, id: def.id }),
          Object.hasOwn(saved, def.id) ? saved[def.id] : def.default,
        ]),
      );
    },
    write: ({ id, value }) => {
      db().set({ key: id, value, scope: "global" }); // null = xóa, về mặc định
    },
    readOwn: ({ key, fallback }) =>
      getService({ id: "settings", needs: ["get"] })?.get({
        id: `extension.${key}`,
        fallback,
      }) ?? fallback,
    shorthands: () =>
      getService({ id: "settings", needs: ["shorthands"] })?.shorthands() ??
      NO_SHORTHANDS,
    onChange: ({ listener }) =>
      db().onDidChange({ listener: ({ key }) => listener({ ids: [key] }) }),
    removeAll({ extId }) {
      db()
        .keys({ scope: "global" })
        .filter((key) => key.startsWith(`${extId}.`))
        .forEach((key) => db().delete({ key, scope: "global" }));
    },
  };
}

module.exports = { createSettingValues };
