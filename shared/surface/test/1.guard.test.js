// test/1.guard.test.js
// Chạy: node --test shared/surface/test/1.guard.test.js

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkPack } = require("../guard");
const { buildSheets } = require("../css-rules");
const { createSheetTransform } = require("../transform");
const { createSurfaceCatalog } = require("../catalog");

const CATALOG = {
  editor: {
    version: 1,
    vars: { "--bg-image": {}, "--surface-alpha": {} },
    parts: {
      "editor-bg": { host: "module-editor" },
      tab: { host: "ed-editor-pane" },
    },
    events: { "file-saved": { dom: "workbench:file-saved" } },
    slots: { toolbar: {} },
  },
};
const ASSETS = {
  bg: "data:image/png;base64,AAAA",
  evil: "javascript:alert(1)",
};
const resolveAsset = ({ id }) => ASSETS[id] ?? null;
const check = (pack) => checkPack({ pack, catalog: CATALOG, resolveAsset });
const rule = (css, extra = {}) => ({
  module: "editor",
  part: "editor-bg",
  css,
  ...extra,
});
const BG = rule({
  "background-image": "url($asset.bg)",
  opacity: "var(--surface-alpha)",
});
const ITEM = { label: "Save", command: { module: "editor", name: "saveAll" } };

test("pack hợp lệ được chấp nhận", () => {
  const pack = {
    styles: [BG, rule({ color: "#fff" }, { part: "tab", state: "hover" })],
    slots: [{ module: "editor", slot: "toolbar", items: [ITEM] }],
    events: [{ module: "editor", name: "file-saved" }],
    vars: ["--bg-image"],
  };
  assert.deepEqual(check(pack), { ok: true });
});

const BAD_CSS = [
  [{ position: "fixed" }, "whitelist"],
  [{ "background-image": "url(https://evil.test/x.png)" }, "không được phép"],
  [{ color: "var(--unknown)" }, "chưa khai báo"],
  [{ "background-image": "url($asset.nope)" }, "asset"],
  [{ "background-image": "url($asset.evil)" }, "asset"],
  [{ color: "red;position:fixed" }, "không được phép"],
  [{ color: "x".repeat(201) }, "≤"],
];
BAD_CSS.forEach(([css, expected]) =>
  test(`từ chối css ${JSON.stringify(css).slice(0, 40)}`, () => {
    const result = check({ styles: [rule(css)] });
    assert.equal(result.ok, false);
    assert.match(result.error, new RegExp(expected));
  }),
);

const BAD_TARGET = [
  [{ styles: [{ module: "x", part: "tab", css: {} }] }, "không có surface"],
  [{ styles: [rule({}, { part: "nope" })] }, "chưa khai báo"],
  [{ styles: [rule({}, { state: "visited" })] }, "state"],
  [{ styles: "nope" }, "phải là mảng"],
  [{ slots: [{ module: "editor", slot: "nope", items: [] }] }, "slot"],
  [
    {
      slots: [
        { module: "editor", slot: "toolbar", items: Array(21).fill(ITEM) },
      ],
    },
    "≤ 20",
  ],
  [{ events: [{ module: "editor", name: "nope" }] }, "event"],
  [{ vars: ["--nope"] }, "biến"],
];
BAD_TARGET.forEach(([pack, expected]) =>
  test(`từ chối ${JSON.stringify(pack).slice(0, 40)}`, () => {
    assert.match(check(pack).error, new RegExp(expected));
  }),
);

test("buildSheets gom theo host, resolve $asset", () => {
  const rules = [BG, rule({ color: "#fff" }, { part: "tab", state: "hover" })];
  assert.deepEqual(buildSheets({ rules, catalog: CATALOG, resolveAsset }), {
    "module-editor":
      '[part~="editor-bg"]{background-image:url("data:image/png;base64,AAAA");opacity:var(--surface-alpha)}',
    "ed-editor-pane": '[part~="tab"]:hover{color:#fff}',
  });
});

test("transform: ném lỗi khi rule sai, dựng sheets khi đúng", () => {
  const surfaceSheet = createSheetTransform({
    getCatalog: () => CATALOG,
    resolveAsset,
  });
  assert.throws(
    () => surfaceSheet({ rules: [rule({ position: "fixed" })] }),
    /whitelist/,
  );
  assert.deepEqual(Object.keys(surfaceSheet({ rules: [BG] }).sheets), [
    "module-editor",
  ]);
});

test("catalog: điền mặc định, get module lạ trả null, invalidate quét lại", () => {
  let scans = 0;
  const catalog = createSurfaceCatalog({
    scan: () => (++scans, { a: { vars: { x: {} } } }),
  });
  assert.deepEqual(catalog.all().a.parts, {});
  assert.equal(catalog.get({ module: "zzz" }), null);
  catalog.all();
  assert.equal(scans, 1);
  catalog.invalidate();
  catalog.all();
  assert.equal(scans, 2);
});
