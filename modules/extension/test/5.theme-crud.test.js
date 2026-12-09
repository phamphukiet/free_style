// 5.theme-crud.test.js
// Scenario: ext "Sunset" themes the app with hex strings. Create, read, update, delete.
// Run: node modules/extension/test/5.theme-crud.test.js

const fs = require("fs");
const path = require("path");
const { createWorld } = require("./_env");
const { step, check, done } = require("./_check");

const ID = "sunset";
const read = (name) =>
  fs.readFileSync(path.join(__dirname, "samples", name), "utf-8");
const effectOf = (world, key) =>
  world.engine.effectsFor({ id: `${ID}.${key}` })[0];
const varOf = (world, key) => effectOf(world, key)?.payload?.[`--${key}`];
const fieldOf = (world, key) =>
  world.view(ID).fields.find((f) => f.key === key);

async function stepCreate(world) {
  step("1. create, paste hex theme, enable");
  const { id } = await world.usecases.create({ name: "Sunset" });
  check("id is sunset", id === ID, id);
  await world.usecases.save({ id, code: read("theme-sunset.js") });
  await world.usecases.setEnabled({ id, enabled: true });
  check("running", world.view(ID).status === "running", world.view(ID).status);
  check("6 fields", world.view(ID).fields.length === 6);
  check(
    "effect carries hex",
    varOf(world, "bg-primary") === "#2b1d0e",
    String(varOf(world, "bg-primary")),
  );
  check(
    "origin is extension",
    effectOf(world, "bg-primary")?.origin === "extension",
  );
}

function stepRead(world) {
  step("2. user edits one hex");
  world.usecases.setValue({ id: ID, key: "bg-primary", value: "#102030" });
  check("effect follows", varOf(world, "bg-primary") === "#102030");
  check("view shows it", fieldOf(world, "bg-primary")?.value === "#102030");
}

async function stepUpdate(world) {
  step("3. save v2: new default");
  await world.settled();
  await world.usecases.save({ id: ID, code: read("theme-sunset-v2.js") });
  check(
    "new default",
    varOf(world, "accent") === "#ff8800",
    String(varOf(world, "accent")),
  );
  check("user edit survives", varOf(world, "bg-primary") === "#102030");
}

function stepUnsafe(world) {
  step("4. unsafe values are revoked");
  ["red;position:fixed", "url(https://evil.test/a.png)"].forEach((value) => {
    world.usecases.setValue({ id: ID, key: "accent", value });
    check(`revoked: ${value}`, effectOf(world, "accent")?.revoked === true);
  });
}

async function stepDelete(world) {
  step("5. disable, then delete");
  await world.settled();
  const gone = [];
  world.engine.onDidRevoke({
    listener: ({ effects }) => effects.forEach((e) => gone.push(e.source)),
  });
  await world.usecases.setEnabled({ id: ID, enabled: false });
  check(
    "revoked on disable",
    gone.includes(`${ID}.bg-primary`),
    gone.join(","),
  );
  check(
    "settings hidden",
    !world.engine.list().some((i) => i.def.id.startsWith(`${ID}.`)),
  );
  await world.usecases.remove({ id: ID });
  await world.flush();
  const keys = world.settingsStore.keys({ scope: "global" });
  check("saved values gone", !keys.some((k) => k.startsWith(`${ID}.`)));
  check("record gone", !world.usecases.list().some((r) => r.id === ID));
  check("folder gone", !fs.existsSync(path.join(world.home, "extensions", ID)));
}

async function main() {
  const world = createWorld();
  try {
    await stepCreate(world);
    stepRead(world);
    await stepUpdate(world);
    stepUnsafe(world);
    await stepDelete(world);
  } catch (error) {
    console.error("\n💥", error.stack);
    process.exitCode = 1;
  } finally {
    await world.cleanup({ keep: false });
    done();
  }
}

main();
