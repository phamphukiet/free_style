// 4.chat-crud.test.js
// Scenario: chat creates "auto save every 1 minute", finds it, edits, turns on, deletes.
// Run: node modules/extension/test/4.chat-crud.test.js

const path = require("path");
const { createWorld } = require("./_env");
const { step, check, done } = require("./_check");
const activeModules = require("../../active-modules.js");
const { scanCommands } = require("../backend/adapters/commands/scan-commands");
const {
  createCommandBus,
} = require("../backend/adapters/commands/command-bus");
const { exposeExtension } = require("../backend/tool/module-control");
const {
  findHandler,
  findEntitySearch,
} = require("../../../shared/tool/module-control/lookup");

const MODULES_DIR = path.join(__dirname, "..", "..");
const ID = "auto-save";

const source = (minutes) => `module.exports = {
  name: "Auto save",
  settings: { minutes: { label: "Save every", default: ${minutes}, options: [1, 5, 10], unit: "min" } },
  run({ settings, commands }) {
    setInterval(() => commands.editor.saveAll(), settings.minutes * 60000);
  },
};`;

const run = (name, args) => findHandler({ module: "extension", name })(args);
const minutesOf = (world) =>
  world.view(ID).fields.find((f) => f.key === "minutes")?.value;

function stepBus() {
  step("1. Bus lists the extension commands");
  const bus = createCommandBus({
    scan: () => scanCommands({ activeModules, modulesDir: MODULES_DIR }),
    send: () => {},
  });
  const list = bus.list().filter((c) => c.module === "extension");
  const names = list
    .map((c) => c.name)
    .sort()
    .join(",");
  check("4 commands", names === "create,enable,remove,update", names);
  check("create is creator", list.find((c) => c.name === "create")?.creator);
  check("remove is danger", list.find((c) => c.name === "remove")?.danger);
}

async function stepCreate(world) {
  step("2. create: stays OFF, default 1 minute");
  const { id } = await run("create", { name: "Auto Save", code: source(1) });
  const view = world.view(id);
  check("id is auto-save", id === ID, id);
  check("stays OFF", !view.enabled && view.status === "off");
  check("loads without error", view.error === null, view.error);
  check("default is 1", minutesOf(world) === 1, String(minutesOf(world)));
}

async function stepFind() {
  step("3. entity search finds it by name");
  const search = findEntitySearch({ module: "extension", entity: "extension" });
  const found = await search({ query: "auto save", limit: 5 });
  check("candidate id", found[0]?.id === ID, JSON.stringify(found));
}

async function stepRewrite(world) {
  step("4. update: new code, default 5");
  await run("update", { id: ID, code: source(5) });
  check("default is 5", minutesOf(world) === 5, String(minutesOf(world)));
}

async function stepToggle(world) {
  step("5. enable on / off");
  await run("enable", { id: ID, enabled: true });
  check("running", world.view(ID).status === "running", world.view(ID).status);
  await run("enable", { id: ID, enabled: false });
  check("off", world.view(ID).status === "off");
}

async function stepRemove(world) {
  step("6. remove");
  await run("remove", { id: ID });
  check("gone", !world.usecases.list().some((row) => row.id === ID));
}

async function stepBadCode(world) {
  step("7. bad code is rolled back");
  const bad = await run("create", { name: "Broken", code: "}{" }).catch(
    (e) => e,
  );
  check("handler throws", bad instanceof Error);
  check("no orphan", !world.usecases.list().some((r) => r.id === "broken"));
}

async function main() {
  const world = createWorld();
  try {
    exposeExtension({ usecases: world.usecases });
    stepBus();
    await stepCreate(world);
    await stepFind();
    await stepRewrite(world);
    await stepToggle(world);
    await stepRemove(world);
    await stepBadCode(world);
  } catch (error) {
    console.error("\n💥", error.stack);
    process.exitCode = 1;
  } finally {
    await world.cleanup({ keep: false });
    done();
  }
}

main();
