// search.js
// Step 2 of the chat flow: keywords -> Candidate[]. Local, 0 LLM calls.
// Rule: if any setting matches ALL keywords, only those are kept
// ("font size" -> fontSize, not fontFamily).

const {
  createLog,
  searchRequest,
  describeSearch,
  describeCandidates,
} = require("../deps");
const { keywordsOf } = require("./normalize");
const { haystackOf } = require("./haystack");
const { scoreOf } = require("./score");
const { toCandidate } = require("./candidate");

const log = createLog({ filename: __filename });
const ENTITY = "setting";

const byRank = (a, b) =>
  b.score - a.score || a.item.def.id.localeCompare(b.item.def.id);

function rank({ items, keywords }) {
  const scored = items
    .map((item) => ({
      item,
      ...scoreOf({ fields: haystackOf({ def: item.def }), keywords }),
    }))
    .filter((row) => row.hit > 0);
  const best = Math.max(0, ...scored.map((row) => row.hit));
  return scored.filter((row) => row.hit === best).sort(byRank);
}

/** @param {{ engine: object }} args */
function createSearch({ engine }) {
  return function search(request) {
    const { entity, query, limit } = searchRequest(request);
    const keywords = keywordsOf(query);
    const foreign = entity !== "" && entity !== ENTITY;
    if (foreign || keywords.length === 0) return [];
    const found = rank({ items: engine.list(), keywords })
      .slice(0, Math.max(1, limit))
      .map(({ item }) => toCandidate({ def: item.def }));
    log.say({
      task: "Search",
      message: `${describeSearch({ entity, query, limit })} -> ${describeCandidates(found)}`,
    });
    return found;
  };
}

module.exports = { createSearch };
