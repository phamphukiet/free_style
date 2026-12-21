import { html } from "lit";

export function statusbarTemplate(host) {
  return html`
    <contrib-scope host="workbench-statusbar"></contrib-scope>
    <span part="statusbar">${host.branch}</span>
    <span part="statusbar">${host.encoding}</span>
    <span part="statusbar">${host.language}</span>
    <span class="statusbar-right" part="statusbar">${host.cursorPosition}</span>
  `;
}
