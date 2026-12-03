// Target do frontend của settings xử lý (frontend/effects/*.js, shared/renderer/contrib).
module.exports = {
  "css.vars": { via: "surface.vars", sets: true },
  "css.sheet": {
    via: "surface.sheet",
    pack: { key: "styles", field: "rules" },
  },
  "ext.slot": { via: "surface.slot", pack: { key: "slots", field: "slots" } },
  "monaco.theme": {},
};
