// build-manifest.js — info đọc từ code ext → manifest đầy đủ cho settings.
// Pack được kiểm với surface catalog TRƯỚC khi biên dịch để lỗi hiện ngay ở dòng ext.

const { expandSettings } = require("../domain/expand-settings");

/** @param {{ settings: object, checkPack: ({pack}) => {ok, error} }} deps */
function createBuildManifest({ settings, checkPack }) {
  return function buildManifest({ id, info }) {
    const verdict = info.pack ? checkPack({ pack: info.pack }) : { ok: true };
    if (!verdict.ok) throw new Error(`pack: ${verdict.error}`);
    return expandSettings({
      extId: id,
      name: info.name,
      settings: info.settings,
      pack: info.pack,
      shorthands: settings.shorthands(),
    });
  };
}

module.exports = { createBuildManifest };