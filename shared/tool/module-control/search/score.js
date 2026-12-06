// score.js
// score = sum over keywords of the heaviest field that has a word starting with it.
// hit   = how many keywords were found at all (coverage).

const bestWeight = ({ fields, keyword }) =>
  Math.max(
    0,
    ...fields
      .filter((field) => field.words.some((word) => word.startsWith(keyword)))
      .map((field) => field.weight),
  );

/** @param {{ fields: object[], keywords: string[] }} args */
function scoreOf({ fields, keywords }) {
  const weights = keywords.map((keyword) => bestWeight({ fields, keyword }));
  return {
    score: weights.reduce((sum, weight) => sum + weight, 0),
    hit: weights.filter(Boolean).length,
  };
}

module.exports = { scoreOf };
