// pv-sidebar/sidebar.js
import { LitElement, unsafeCSS } from "lit";
import { pvSidebarTemplate } from "./sidebar.template.js";
import styles from "./sidebar.css?inline";
import { registry } from "@modules/registry.js";

class PvSidebarElement extends LitElement {
  static styles = unsafeCSS(styles);

  static properties = { activeId: { type: String } };

  constructor() {
    super();
    this.activeId = "";
    this._unsubProviders = null;
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("providers:select", this.handleProviderSelect);
    this._unsubProviders = registry.on("providers:changed", () =>
      this.requestUpdate(),
    );
  }

  disconnectedCallback() {
    window.removeEventListener("providers:select", this.handleProviderSelect);
    this._unsubProviders?.();
    super.disconnectedCallback();
  }

  handleProviderSelect = (e) => {
    this.activeId = e.detail?.providerId || "";
  };

  handleSelect(id) {
    this.activeId = id;
    window.dispatchEvent(
      new CustomEvent("providers:select", { detail: { providerId: id } })
    );
  }

  render() {
    return pvSidebarTemplate(this);
  }
}

customElements.define("module-pv-sidebar", PvSidebarElement);
