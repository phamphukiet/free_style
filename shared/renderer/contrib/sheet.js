// sheet.js
// Nạp CSS text vào các scope (shadow root của part) bằng adoptedStyleSheets, khóa theo source.

const roots = new Map(); // host -> Map<root, số instance>
const sheets = new Map(); // "source|host" -> CSSStyleSheet

const keyOf = ({ source, host }) => `${source}|${host}`;
const rootsOf = ({ host }) => [...(roots.get(host)?.keys() ?? [])];

function attach({ root, sheet }) {
  if (root.adoptedStyleSheets.includes(sheet)) return;
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
}

const detach = ({ root, sheet }) => {
  root.adoptedStyleSheets = root.adoptedStyleSheets.filter(
    (item) => item !== sheet,
  );
};

export function setSheet({ source, host, css }) {
  const key = keyOf({ source, host });
  const sheet = sheets.get(key) ?? new CSSStyleSheet();
  sheet.replaceSync(css);
  sheets.set(key, sheet);
  rootsOf({ host }).forEach((root) => attach({ root, sheet }));
}

export function clearSource({ source }) {
  const prefix = `${source}|`;
  [...sheets]
    .filter(([key]) => key.startsWith(prefix))
    .forEach(([key, sheet]) => {
      const host = key.slice(prefix.length);
      rootsOf({ host }).forEach((root) => detach({ root, sheet }));
      sheets.delete(key);
    });
}

// Scope mới xuất hiện (VD ed-tree-item vừa mở rộng) tự nhận mọi sheet đang có cho host đó.
export function addRoot({ host, root }) {
  const counts = roots.get(host) ?? new Map();
  counts.set(root, (counts.get(root) ?? 0) + 1);
  roots.set(host, counts);
  sheets.forEach(
    (sheet, key) => key.endsWith(`|${host}`) && attach({ root, sheet }),
  );
}

export function removeRoot({ host, root }) {
  const counts = roots.get(host);
  const left = (counts?.get(root) ?? 0) - 1;
  if (left > 0) counts.set(root, left);
  else counts?.delete(root);
}
