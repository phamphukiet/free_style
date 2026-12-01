// slot/slot.template.js
import { html } from "lit";

export function slotTemplate(host) {
  return html`${host.items.map(
    (item) =>
      html`<button class="slot-btn" @click=${() => host.handleClick(item)}>
        ${item.label}
      </button>`,
  )}`;
}
