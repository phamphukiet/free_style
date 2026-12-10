// app-events.js
// Events raised by the app itself for extensions (not forwarded from the renderer).

const CLOSING = Object.freeze({ module: "extension", name: "app-closing" });
const keyOf = ({ module, name }) => `${module}.${name}`;

module.exports = { CLOSING, CLOSING_KEY: keyOf(CLOSING), keyOf };