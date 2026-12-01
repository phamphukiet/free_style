// slots.js
// Kho item UI mà ext đẩy vào slot (dữ liệu JSON, không HTML). Khóa theo source để thu hồi.

const bySource = new Map(); // source -> [{ module, slot, items }]

const notify = () =>
  window.dispatchEvent(new CustomEvent("contrib:slots-changed"));

export function setSlots({ source, slots }) {
  bySource.set(source, slots);
  notify();
}

export function clearSlots({ source }) {
  if (bySource.delete(source)) notify();
}

// name = "<module>.<slot>", VD "editor.toolbar".
export function itemsFor({ name }) {
  return [...bySource.values()]
    .flat()
    .filter((slot) => `${slot.module}.${slot.slot}` === name)
    .flatMap((slot) => slot.items);
}
