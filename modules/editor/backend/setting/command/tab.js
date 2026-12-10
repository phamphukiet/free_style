// tab.js: lệnh thao tác tab/pane. Chạy ở renderer.
module.exports = {
  closeTab: {
    label: "Close current tab",
    aliases: ["close pane"],
    runIn: "renderer",
  },
  split: {
    label: "Split current tab into two panes",
    aliases: ["split pane"],
    runIn: "renderer",
  },
};
