// haystack.js
// Where an item can be found. Heavier field = stronger match.
// A module fills `fields` (label, id, group, tags, aiHint, description) via fieldsOf;
// to change weights it passes `weights` to expose().

const { wordsOf } = require("./normalize");

const WEIGHTS = {
  label: 5,
  id: 4,
  group: 3,
  tags: 3,
  aiHint: 2,
  description: 1,
};

/** @param {{ fields: object, weights?: object }} args */
function haystackOf({ fields, weights = WEIGHTS }) {
  return Object.entries(weights).map(([field, weight]) => ({
    weight,
    words: wordsOf([].concat(fields[field] ?? []).join(" ")),
  }));
}

module.exports = { haystackOf, WEIGHTS };
