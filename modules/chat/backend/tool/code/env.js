// env.js
// Per-turn state. `seen` = lowercase absolute paths read IN FULL (update needs them).

const createEnv = ({ root, seen = [] }) => ({ root, seen: new Set(seen) });

module.exports = { createEnv };
