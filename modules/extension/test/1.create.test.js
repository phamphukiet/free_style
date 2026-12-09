// 1.create.test.js
// Creates a real "Auto Save" extension in the global store (~/.vibe, or VIBE_HOME).
// CLOSE THE APP first, run this, then reopen the app: Settings > Extension.
// Run: node modules/extension/test/1.create.test.js

// ===== Change only these constants =====
const EXT_NAME = "Auto Save"; // id becomes "auto-save"
const ENABLE = false; // true: also switch it on (it is saved as enabled)
// =======================================

const fs = require("fs");
const path = require("path");
const { createWorld } = require("./_env");
const { slug } = require("../backend/domain/ext-id");
const { step, say, code, json } = require("./_show");

const exists = ({ world, id }) =>
  world.usecases.list().some((row) => row.id === id);

const sampleOf = ({ world }) =>
  world.usecases.languages().find((lang) => lang.id === "js").sample;

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return {};
  }
};

// Reuse the extension when it already exists, so reruns never make "auto-save-2".
async function ensureExtension({ world }) {
  const wanted = slug(EXT_NAME);
  if (exists({ world, id: wanted })) {
    say(`"${wanted}" already exists, only its code is reset`);
    return wanted;
  }
  const { id } = await world.usecases.create({ name: EXT_NAME });
  say(`created "${id}"`);
  return id;
}

async function showDisk({ world, id }) {
  await world.flush();
  const file = world.view(id).file;
  say(`global dir     : ${world.home}`);
  say(
    `code file      : ${file} (${fs.existsSync(file) ? "exists" : "MISSING"})`,
  );
  say("extensions.json:");
  json(readJson(path.join(world.home, "extensions.json"))[id] ?? "(no record)");
}

async function main() {
  const world = createWorld({ real: true });
  try {
    step("1. Create (or reuse) the extension");
    const id = await ensureExtension({ world });

    step("2. Write the sample code");
    const sample = sampleOf({ world });
    code(sample);
    await world.usecases.save({ id, code: sample });

    if (ENABLE) {
      step("3. Switch it on");
      await world.usecases.setEnabled({ id, enabled: true });
    }

    const view = world.view(id);
    step("Result in the store");
    say(
      `name: ${view.name} | status: ${view.status} | error: ${view.error ?? "none"}`,
    );
    await showDisk({ world, id });

    step("Now reopen the app: Settings > Extension should list this extension");
  } catch (error) {
    console.error("\n💥 Unexpected error:", error.stack);
    process.exitCode = 1;
  } finally {
    await world.cleanup({ keep: false }); // real dir: only closes storage, deletes nothing
  }
}

main();
