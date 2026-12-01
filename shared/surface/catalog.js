// catalog.js
// Surface catalog: các "điểm mở" mỗi module cho phép dữ liệu tác động. Build lazy 1 lần.
// Mỗi module gồm (mỗi mục là 1 file trong surface/):
//   version  : số nguyên, đổi khi phá hợp đồng
//   vars     : { "--bg-image": { type: "asset" }, "--surface-alpha": { type: "number", min, max } }
//   parts    : { tab: { host: "ed-editor-pane" } }   host = thẻ có <contrib-scope host="...">
//   events   : { "file-saved": { dom: "workbench:file-saved" } }
//   slots    : { toolbar: {} }   → <contrib-slot name="<module>.toolbar">

const { own } = require("../common/types");

const EMPTY = { version: 1, vars: {}, parts: {}, events: {}, slots: {} };

/** @param {{ scan: () => object }} deps */
function createSurfaceCatalog({ scan }) {
  let table = null;
  const build = () =>
    Object.fromEntries(
      Object.entries(scan()).map(([id, defs]) => [id, { ...EMPTY, ...defs }]),
    );
  const all = () => (table ??= build());

  return {
    all,
    get: ({ module }) => own({ object: all(), key: module }) ?? null,
    invalidate: () => {
      table = null;
    },
  };
}

module.exports = { createSurfaceCatalog };