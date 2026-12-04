// check.js
// App-side validation of what the agent filled in. 0 calls.

const { argsError, toSchema } = require("../deps");
const { entitiesOf } = require("./lookup");

const CAST = { string: String, number: Number };
const castTo = ({ type, value }) => (CAST[type] ?? ((v) => v))(value);

const isKnown = ({ candidates, entity, id }) =>
  candidates.some((c) => c.entity === entity && c.id === id);

// Every entity value must be a resolved candidate of the SAME entity.
function entityError({ def, args, candidates }) {
  const bad = entitiesOf({ def }).find(
    ({ key, entity }) =>
      args[key] !== undefined &&
      ![].concat(args[key]).every((id) => isKnown({ candidates, entity, id })),
  );
  return bad ? `unknown ${bad.entity} "${args[bad.key]}"` : null;
}

/** @returns {string|null} reason, or null when args are acceptable */
function check({ def, args, candidates }) {
  return (
    argsError({ schema: def.args, args }) ??
    entityError({ def, args, candidates })
  );
}

// Candidates the agent actually chose, and that restrict a value to options.
const chosenOf = ({ def, args, candidates }) =>
  entitiesOf({ def })
    .map(({ key, entity }) =>
      candidates.find((c) => c.entity === entity && c.id === args[key]),
    )
    .filter((c) => c?.options?.length > 0);

// Options come back cast to the arg's declared type (30 -> "30"), so a value
// picked from a button passes argsError when the step resumes.
function mismatch({ def, chosen, args }) {
  const key = chosen.valueKey ?? "value";
  const given = args[key];
  const accepted = chosen.options.some(
    (o) => String(o.value) === String(given),
  );
  if (given === undefined || accepted) return null;
  const type = toSchema(def.args)[key]?.type;
  const options = chosen.options.map((o) => ({
    ...o,
    value: castTo({ type, value: o.value }),
  }));
  return { key, entity: chosen, options };
}

// First chosen entity whose value is outside its options. After the user picks,
// execute() runs again and the next mismatch (if any) is asked.
function choiceOf({ def, args, candidates }) {
  return (
    chosenOf({ def, args, candidates })
      .map((chosen) => mismatch({ def, chosen, args }))
      .find(Boolean) ?? null
  );
}

module.exports = { check, choiceOf };
