// 5.theme-crud.test.js
// Creates a real "Sunset" theme extension in the global store (~/.vibe, or VIBE_HOME).
// CLOSE THE APP first, run this, then reopen the app: Settings > Extension,
// and the Sunset colors should already be painted.
// Run: node modules/extension/test/5.theme-crud.test.js

// ===== Change only these constants =====
const EXT_NAME = "Sunset"; // id becomes "sunset"
const VERSION = "v1"; // "v1" = samples/theme-sunset.js, "v2" = samples/theme-sunset-v2.js (rerun to update)
const ENABLE = true; // a theme only shows when the extension is on
// =======================================

const fs = require("fs");
const path = require("path");
const { createWorld } = require("./_env");
const { slug } = require("../backend/domain/ext-id");
const { step, say, code, json } = require("./_show");

const SAMPLES = { v1: "theme-sunset.js", v2: "theme-sunset-v2.js" };

const readSample = () =>
  fs.readFileSync(path.join(__dirname, "samples", SAMPLES[VERSION]), "utf-8");

const exists = ({ world, id }) =>
  world.usecases.list().some((row) => row.id === id);

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return {};
  }
};

// Reuse the extension when it exists, so reruns never create "sunset-2".
async function ensureExtension({ world }) {
  const wanted = slug(EXT_NAME);
  if (exists({ world, id: wanted })) {
    say(`"${wanted}" already exists, only its code is replaced`);
    return wanted;
  }
  const { id } = await world.usecases.create({ name: EXT_NAME });
  say(`created "${id}"`);
  return id;
}

// What the app will paint: one css.vars effect per field.
function showEffects({ world, id }) {
  world.view(id).fields.forEach(({ key, value }) => {
    const effect = world.engine.effectsFor({ id: `${id}.${key}` })[0];
    const painted = effect?.revoked
      ? "REVOKED"
      : JSON.stringify(effect?.payload);
    say(`${key} = ${value}  ->  ${painted}`);
  });
}

async function showDisk({ world, id }) {
  await world.flush();
  say(`global dir : ${world.home}`);
  say(`code file  : ${world.view(id).file}`);
  say("extensions.json:");
  json(readJson(path.join(world.home, "extensions.json"))[id] ?? "(no record)");
}

async function main() {
  const world = createWorld({ real: true });
  try {
    step("1. Create (or reuse) the extension");
    const id = await ensureExtension({ world });

    step(`2. Write the ${VERSION} theme code`);
    const source = readSample();
    code(source);
    await world.usecases.save({ id, code: source });

    if (ENABLE) {
      step("3. Switch it on");
      await world.usecases.setEnabled({ id, enabled: true });
    }

    const view = world.view(id);
    step("Result");
    say(
      `name: ${view.name} | status: ${view.status} | error: ${view.error ?? "none"}`,
    );
    if (ENABLE) showEffects({ world, id });
    await showDisk({ world, id });
    step("Reopen the app: Settings > Extension lists Sunset, theme is painted");
  } catch (error) {
    console.error("\n💥 Unexpected error:", error.stack);
    process.exitCode = 1;
  } finally {
    await world.cleanup({ keep: false }); // real dir: only closes storage, deletes nothing
  }
}

main();
