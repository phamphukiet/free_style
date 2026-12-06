// haystack.js
// Where a setting can be found. Heavier field = stronger match. Module authors
// improve search by filling tags / description / aiHint, not by editing chat.

const { wordsOf } = require("./normalize");

const WEIGHTS = {
  label: 5,
  id: 4,
  group: 3,
  tags: 3,
  aiHint: 2,
  description: 1,
};

/** @param {{ def: object }} args @returns {{ weight: number, words: string[] }[]} */
function haystackOf({ def }) {
  return Object.entries(WEIGHTS).map(([field, weight]) => ({
    weight,
    words: wordsOf([].concat(def[field] ?? []).join(" ")),
  }));
}

module.exports = { haystackOf, WEIGHTS };
