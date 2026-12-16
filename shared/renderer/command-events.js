// Relay "command:done" of one module to the CustomEvent the UI already listens to.
export function relayCommandDone({ module, event }) {
  window.api?.command?.onDone(({ module: done }) => {
    if (done === module) window.dispatchEvent(new CustomEvent(event));
  });
}
