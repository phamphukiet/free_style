// surface-guide.js
// Lists what the app really lets an extension touch, read from the live catalog.
// Nothing here names a feature: a new surface file shows up by itself.

const { getCatalog } = require("../../../../../../shared/surface");
const { getBus } = require("../../../../../../shared/command");
const { PROPS } = require("../../../../../../shared/surface/css-value");

const MAX_COMMANDS = 30;
const keys = (table) => Object.keys(table ?? {});

function varText([name, spec]) {
  const range = spec.min === undefined ? "" : ` ${spec.min}-${spec.max}`;
  return `${name} (${spec.type}${range})`;
}

function rowsOf([module, surface]) {
  const rows = [
    ["vars", Object.entries(surface.vars).map(varText)],
    ["parts", keys(surface.parts)],
    ["slots", keys(surface.slots)],
    ["events", keys(surface.events).map((name) => `${module}.${name}`)],
  ];
  return rows
    .filter(([, list]) => list.length > 0)
    .map(([kind, list]) => `${module} ${kind}: ${list.join(", ")}`);
}

// One rule/slot skeleton built from the first declared part/slot, if any.
function skeletons({ catalog }) {
  const out = [];
  for (const [module, surface] of Object.entries(catalog)) {
    const [part] = keys(surface.parts);
    const [slot] = keys(surface.slots);
    const [first] = keys(surface.vars);
    const value = first ? `var(${first})` : "<value>";
    if (part)
      out.push(
        `styles item: ${JSON.stringify({ module, part, state: "hover", css: { "background-color": value } })}`,
      );
    if (slot)
      out.push(
        `slots item: ${JSON.stringify({ module, slot, items: [{ label: "<text>", command: { module: "<m>", name: "<action>", args: {} } }] })}`,
      );
  }
  return out;
}

const commandLines = () =>
  getBus()
    .list()
    .slice(0, MAX_COMMANDS)
    .map((def) => `${def.module}.${def.name}`);

/** Text block appended to the extension code guide. */
function surfaceGuide() {
  const catalog = getCatalog().all();
  return [
    "Surface this app opens to extensions (use ONLY these names):",
    ...Object.entries(catalog).flatMap(rowsOf),
    ...skeletons({ catalog }),
    `css properties allowed in styles: ${[...PROPS].join(", ")}.`,
    `Commands a slot button may run: ${commandLines().join(", ")}.`,
  ].join("\n");
}

module.exports = { surfaceGuide };
