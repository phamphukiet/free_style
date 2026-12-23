// actions.js
// Central registry for Monaco editor actions (context menu items, keybindings).
// Mirrors bindEditor in options.js so tools register actions without touching editor.js.

const hosts = new Map(); // host -> Map<actionId, disposable>
const descriptors = new Map(); // actionId -> actionDescriptor

function attachAction({ host, descriptor }) {
  const disposables = hosts.get(host);
  if (!disposables || !host.instance) return;
  disposables.get(descriptor.id)?.dispose();
  const disposable = host.instance.addAction(descriptor);
  disposables.set(descriptor.id, disposable);
}

export function registerAction(descriptor) {
  descriptors.set(descriptor.id, descriptor);
  hosts.forEach((_, host) => attachAction({ host, descriptor }));
}

export function bindActions({ host }) {
  const disposables = new Map();
  hosts.set(host, disposables);
  descriptors.forEach((descriptor) => attachAction({ host, descriptor }));
  return () => {
    disposables.forEach((d) => d.dispose());
    disposables.clear();
    hosts.delete(host);
  };
}
