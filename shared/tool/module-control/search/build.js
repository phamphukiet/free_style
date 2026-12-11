// build.js
// createEntitySearch: the search every module shares. Local, 0 LLM calls.
// Rule: if any item matches ALL keywords, only those are kept
// ("font size" -> fontSize, not fontFamily).

const { createLog } = require("../log");
const {
  searchRequest,
  describeSearch,
  describeCandidates,
} = require("../../../obj/command");
const { keywordsOf } = require("./normalize");
const { haystackOf } = require("./haystack");
const { scoreOf } = require("./score");

const log = createLog({ filename: __filename });

const byRank = (a, b) => b.score - a.score || a.key.localeCompare(b.key);

function rank({ items, keywords, fieldsOf, weights }) {
  const scored = items
    .map((item) => {
      const fields = fieldsOf(item);
      const found = scoreOf({
        fields: haystackOf({ fields, weights }),
        keywords,
      });
      return { item, key: String(fields.id ?? ""), ...found };
    })
    .filter((row) => row.hit > 0);
  const best = Math.max(0, ...scored.map((row) => row.hit));
  return scored.filter((row) => row.hit === best).sort(byRank);
}

async function listAll({ list, known, limit, toCandidate }) {
  const items = await list({ known });
  return items.slice(0, Math.max(1, limit)).map((item) => toCandidate(item));
}

/**
 * @param {{ entity: string,
 *   list: (arg: { known: object[] }) => object[] | Promise<object[]>,
 *   fieldsOf: (item: object) => object,
 *   toCandidate: (item: object) => object,
 *   weights?: object }} args
 */
function createEntitySearch({ entity, list, fieldsOf, toCandidate, weights }) {
  return async function search(request) {
    const { query, limit, known, all } = searchRequest(request);
    if (all) return listAll({ list, known, limit, toCandidate });
    const keywords = keywordsOf(query);
    if (keywords.length === 0) return [];
    const items = await list({ known });
    const found = rank({ items, keywords, fieldsOf, weights })
      .slice(0, Math.max(1, limit))
      .map(({ item }) => toCandidate(item));
    log.say({
      task: "Search",
      message: `${describeSearch({ entity, query, limit })} -> ${describeCandidates(found)}`,
    });
    return found;
  };
}

module.exports = { createEntitySearch };
