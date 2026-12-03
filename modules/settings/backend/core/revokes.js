// revokes.js
// Setting biến mất sau khi registry dựng lại (ext tắt/xóa) → phát effect revoked để renderer thu hồi.
// Setting còn mà payload không dựng được: effects.js tự phát revoked.

const targetsOf = ({ registry }) =>
  new Map(
    registry
      .all()
      .filter((def) => def.effects.length > 0)
      .map((def) => [def.id, def.effects.map((effect) => effect.target)]),
  );

function createRevokes({ registry }) {
  const listeners = new Set();

  function emit(effects) {
    listeners.forEach((listener) => {
      try {
        listener({ effects });
      } catch (error) {
        console.error("[settings] listener lỗi:", error);
      }
    });
  }

  /** Chạy invalidate, phát thu hồi cho setting đã mất. Trả về id đã mất. */
  function sweep({ invalidate }) {
    const before = targetsOf({ registry });
    invalidate();
    const alive = new Set(registry.all().map((def) => def.id));
    const gone = [...before].filter(([id]) => !alive.has(id));
    const effects = gone.flatMap(([id, targets]) =>
      targets.map((target) => ({ target, source: id, revoked: true })),
    );
    if (effects.length > 0) emit(effects);
    return gone.map(([id]) => id);
  }

  return {
    sweep,
    onDidRevoke: ({ listener }) => {
      listeners.add(listener);
      return { dispose: () => listeners.delete(listener) };
    },
  };
}

module.exports = { createRevokes };
