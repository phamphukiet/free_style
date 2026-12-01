// index.js
// Điểm vào duy nhất: require("shared/surface") → catalog, kiểm pack, transform.

const path = require("path");
const activeModules = require("../../modules/active-modules.js");
const { getAsset } = require("../assets/registry");
const { scanSurfaces } = require("./scan");
const { createSurfaceCatalog } = require("./catalog");
const { createSheetTransform } = require("./transform");
const { checkPack } = require("./guard");

const MODULES_DIR = path.join(__dirname, "..", "..", "modules");
let catalog = null;

const getCatalog = () =>
  (catalog ??= createSurfaceCatalog({
    scan: () => scanSurfaces({ activeModules, modulesDir: MODULES_DIR }),
  }));

const resolveAsset = ({ id }) => getAsset(id);
const tableOf = () => getCatalog().all();

const sheetTransform = createSheetTransform({
  getCatalog: tableOf,
  resolveAsset,
});
const checkSurfacePack = ({ pack }) =>
  checkPack({ pack, catalog: tableOf(), resolveAsset });

module.exports = { getCatalog, sheetTransform, checkSurfacePack };
