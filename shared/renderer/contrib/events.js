// events.js
// Cầu renderer ↔ main của contribution host:
//   · CustomEvent mà surface công bố → tín hiệu gửi main (ext nghe qua sandbox events.on)
//   · chạy command do slot yêu cầu
// Cần window.api.surface.catalog() và window.api.contrib.{emit, run} (thêm ở preload).

const toast = (message) =>
  window.dispatchEvent(
    new CustomEvent("workbench:toast", { detail: { message } }),
  );

function plain(detail) {
  try {
    return JSON.parse(JSON.stringify(detail ?? null));
  } catch {
    return null;
  }
}

function listen({ module, name, dom }) {
  const handler = (e) =>
    window.api.contrib.emit({ module, name, detail: plain(e.detail) });
  window.addEventListener(dom, handler);
  return () => window.removeEventListener(dom, handler);
}

const eventsOf = (catalog) =>
  Object.entries(catalog).flatMap(([module, surface]) =>
    Object.entries(surface.events).map(([name, def]) => ({
      module,
      name,
      dom: def.dom,
    })),
  );

export async function bridgeEvents() {
  const catalog = (await window.api?.surface?.catalog()) ?? {};
  const offs = eventsOf(catalog).map(listen);
  return () => offs.forEach((off) => off());
}

export async function runCommand({ module, name, args }) {
  try {
    return await window.api.contrib.run({ module, name, args });
  } catch (error) {
    toast(error.message);
    return null;
  }
}
