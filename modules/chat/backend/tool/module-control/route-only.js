// route-only.js
// Debug gate: reply with the picked route instead of running it.

const { outcomeChat } = require("./deps");

const enabled = () => process.env.VIBE_ROUTE_ONLY === "1";

const show = ({ route }) =>
  outcomeChat({
    content: JSON.stringify([route.module, route.action, route.target]),
  });

module.exports = { enabled, show };
