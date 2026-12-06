// normalize.js
// Free text -> comparable words. "editor.fontSize" -> "editor font size",
// "Tự động lưu" -> "tu dong luu". Accent-insensitive so Vietnamese input matches.

const MARKS = /[\u0300-\u036f]/g;
const MIN_LENGTH = 2;

const normalize = (text) =>
  String(text ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2") // split camelCase before lowercasing
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(MARKS, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const wordsOf = (text) => {
  const clean = normalize(text);
  return clean ? clean.split(" ") : [];
};

const keywordsOf = (query) => [
  ...new Set(wordsOf(query).filter((word) => word.length >= MIN_LENGTH)),
];

module.exports = { normalize, wordsOf, keywordsOf };
