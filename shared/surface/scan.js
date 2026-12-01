// scan.js
const { createScanner } = require("../common/scan");

const scanSurfaces = createScanner({ kind: "surface", topic: "surface" });

module.exports = { scanSurfaces };
