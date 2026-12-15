// run.js
// Runs items one by one. Observe: errors become text for the agent.
// Write: stop at the first error, report done / failed / not run. No rollback in v1.

const { opOf } = require("../ops/table");
const { notifyChanged } = require("../sync");
const text = require("./present");

const failText = (error) =>
  error.code === "ENOENT" ? "not found" : error.message;

/** @param {{ items: object[], env: object }} args  @returns {string} */
function observe({ items, env }) {
  if (items.length === 0) return "No path given.";
  return items
    .map((item) => {
      try {
        return opOf(item.op).run({ item, env });
      } catch (error) {
        return `=== ${item.target} ===\nError: ${failText(error)}`;
      }
    })
    .join("\n\n");
}

/** @param {{ plan: { items: object[] }, env: object }} args  @returns {string} */
function runPlan({ plan, env }) {
  const done = [];
  const changed = [];
  let failed = null;
  let at = 0;
  for (; at < plan.items.length; at++) {
    const item = plan.items[at];
    try {
      done.push(opOf(item.op).run({ item, env }));
      changed.push(item.final ?? item.full);
    } catch (error) {
      failed = { label: text.labelOf(item), message: failText(error) };
      break;
    }
  }
  if (changed.length > 0) notifyChanged({ paths: changed });
  const skipped = plan.items.slice(at + (failed ? 1 : 0)).map(text.labelOf);
  return text.report({ done, failed, skipped });
}

module.exports = { observe, runPlan };
