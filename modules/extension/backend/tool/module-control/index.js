// index.js
// What extension tells the chat tool (see shared/tool/module-control/index.js):
//   entity "extension" -> chat step 2.resolve finds an extension by name
//   handlers           -> chat step 5.act runs create / update / remove / enable
// Read = the entity search; the result lists matching extensions.

const { expose } = require("../../../../../shared/tool/module-control");
const { candidate } = require("../../../../../shared/obj/command");

const nameOf = ({ id, info }) => info?.name ?? id;
const fieldsOf = (row) => ({ label: nameOf(row), id: row.id });
const toCandidate = (row) =>
  candidate({
    id: row.id,
    label: nameOf(row),
    type: "extension",
    detail: row.info?.code ?? "",
  });

/** @param {{ usecases: object }} args */
function createHandlers({ usecases }) {
  // New ext stays OFF. Code that fails to load is rolled back, so no empty orphan is left.
  async function create({ name, code }) {
    const { id } = await usecases.create({ name });
    try {
      await usecases.save({ id, code });
    } catch (error) {
      await usecases.remove({ id });
      throw error;
    }
    return { id };
  }
  return {
    create, 
    update: ({ id, code }) => usecases.save({ id, code }),
    remove: ({ id }) => usecases.remove({ id }),
    enable: ({ id, enabled }) => usecases.setEnabled({ id, enabled }),
  };
}

/** @param {{ usecases: object }} args */
function exposeExtension({ usecases }) {
  expose({
    module: "extension",
    entities: {
      extension: { list: () => usecases.list(), fieldsOf, toCandidate },
    },
    handlers: createHandlers({ usecases }),
  });
}

module.exports = { exposeExtension, createHandlers };
