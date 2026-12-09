theme-sunset-v2.js// Sunset theme: one hex string per CSS variable. No color type, just text.
const COLORS = {
  "bg-primary": "#2b1d0e",
  "bg-secondary": "#33230f",
  "text-primary": "#f5deb3",
  accent: "#ff8800",
  border: "#5c4128",
  "statusbar-bg": "#e8590c",
};

const settings = {};
Object.entries(COLORS).forEach(([key, value]) => {
  settings[key] = { label: key, default: value, sets: `--${key}` };
});

module.exports = { name: "Sunset", settings };