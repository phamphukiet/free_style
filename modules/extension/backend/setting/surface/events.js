// events.js
// Declares the app-closing event in the surface catalog so packs may reference it.
// Fired by the main process (adapters/app/close-hook.js); the dom name is reserved.

module.exports = {
  events: { "app-closing": { dom: "extension:app-closing" } },
};