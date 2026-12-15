// sim.js
// Simulated file state for one batch: "create a" then "update a" is valid,
// "remove a" then "update a" is not. Nothing here touches the disk except reads.

const fs = require("fs");

const keyOf = (full) => full.toLowerCase();

/** @param {{ seen: Set<string> }} args */
function createSim({ seen }) {
  const present = new Map(); // key -> exists after earlier ops of this batch
  const known = new Set(seen); // read in full, or created in this batch
const texts = new Map();


  return {
    exists: (full) =>
      present.has(keyOf(full)) ? present.get(keyOf(full)) : fs.existsSync(full),
    known: (full) => known.has(keyOf(full)),
    text: (full) => texts.get(keyOf(full)) ?? fs.readFileSync(full, "utf-8"),
    setText: ({ full, text }) => texts.set(keyOf(full), text),
    set: ({ full, exists }) => {
      present.set(keyOf(full), exists);
      if (exists) known.add(keyOf(full));
      else {
        known.delete(keyOf(full));
        texts.delete(keyOf(full));
      }
    },
  };
}

module.exports = { createSim, keyOf };
