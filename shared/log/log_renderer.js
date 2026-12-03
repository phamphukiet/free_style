// log.js
// Renderer logger, same line format as shared/log: [task - 'module' - 'file']: message

const toLine = ({ task, module, file, message }) =>
  `[${task} - '${module}' - '${file}']: ${message}`;

/** @param {{ module: string, file: string }} args */
export function createLog({ module, file }) {
  return {
    say: ({ task, message = "" }) =>
      console.log(toLine({ task, module, file, message })),
    fail: ({ message = "" }) =>
      console.error(toLine({ task: "Error", module, file, message })),
  };
}
