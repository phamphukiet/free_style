// slot/slot.js
// <contrib-slot name="editor.toolbar">: vẽ item ext đẩy vào slot (chỉ nhãn + command).

import { LitElement, unsafeCSS } from "lit";
import { slotTemplate } from "./slot.template.js";
import styles from "./slot.css?inline";
import { itemsFor } from "../slots.js";
import { runCommand } from "../events.js";

class ContribSlotElement extends LitElement {
  static styles = unsafeCSS(styles);
  static properties = { name: { type: String }, items: { state: true } };

  constructor() {
    super();
    this.name = "";
    this.items = [];
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("contrib:slots-changed", this.refresh);
  }

  disconnectedCallback() {
    window.removeEventListener("contrib:slots-changed", this.refresh);
    super.disconnectedCallback();
  }

  willUpdate(changed) {
    if (changed.has("name")) this.refresh();
  }

  refresh = () => {
    this.items = itemsFor({ name: this.name });
  };

  handleClick(item) {
    return runCommand(item.command);
  }

  render() {
    return slotTemplate(this);
  }
}

customElements.define("contrib-slot", ContribSlotElement);
