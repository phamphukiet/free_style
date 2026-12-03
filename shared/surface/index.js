// index.js
// Điểm vào duy nhất: require("shared/surface") → catalog, kiểm pack, bộ transform.

const path = require("path");
const activeModules = require("../../modules/active-modules.js");
const { getAsset } = require("../assets/registry");
const { scanModules } = require("../common/scan");
const { createSurfaceCatalog } = require("./catalog");
const {
  createSheetTransform,
  createVarsTransform,
  createSlotTransform,
} = require("./transform");
const { checkPack } = require("./guard");

const MODULES_DIR = path.join(__dirname, "..", "..", "modules");
let catalog = null;

const getCatalog = () =>
  (catalog ??= createSurfaceCatalog({
    scan: () =>
      scanModules({ kind: "surface", activeModules, modulesDir: MODULES_DIR }),
  }));

const resolveAsset = ({ id }) => getAsset(id);
const tableOf = () => getCatalog().all();
const deps = { getCatalog: tableOf, resolveAsset };

// Tên khớp `via` trong effect của setting (settings/manifest/targets.js).
const transforms = {
  "surface.sheet": createSheetTransform(deps),
  "surface.vars": createVarsTransform(deps),
  "surface.slot": createSlotTransform(deps),
};

const checkSurfacePack = ({ pack }) =>
  checkPack({ pack, catalog: tableOf(), resolveAsset });

module.exports = { getCatalog, transforms, checkSurfacePack };
