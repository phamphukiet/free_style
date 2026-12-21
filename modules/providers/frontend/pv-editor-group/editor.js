// pv-editor-group/editor.js
import { LitElement, unsafeCSS } from "lit";
import { pvEditorTemplate } from "./editor.template.js";
import styles from "./editor.css?inline";
import { registry } from "@modules/registry.js";

class PvEditorGroupElement extends LitElement {
  static styles = unsafeCSS(styles);
  static properties = {
    activeProviderId: { type: String },
    isAddingCustomKey: { state: true },
  };

  constructor() {
    super();
    this.activeProviderId = "";
    this.isAddingCustomKey = false;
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
    this.isAddingCustomKey = false;
    this.activeProviderId = e.detail.providerId;
  };

  handleSelect(id) {
    this.isAddingCustomKey = false;
    window.dispatchEvent(
      new CustomEvent("providers:select", { detail: { providerId: id } })
    );
  }

  handleAddCustomKey() {
    this.activeProviderId = "";
    this.isAddingCustomKey = true;
  }

  handleCancelCustomKey() {
    this.isAddingCustomKey = false;
  }

  handleCustomKeyCreated(e) {
    this.isAddingCustomKey = false;
    const providerId = e.detail?.providerId || "";
    if (providerId) {
      window.dispatchEvent(
        new CustomEvent("providers:select", { detail: { providerId } }),
      );
    }
  }

  handleBack() {
    this.activeProviderId = "";
    this.isAddingCustomKey = false;
    // also notify sidebar to clear selection if we want
    window.dispatchEvent(
      new CustomEvent("providers:select", { detail: { providerId: "" } })
    );
  }

  render() {
    return pvEditorTemplate(this);
  }
}

customElements.define("module-pv-editor-group", PvEditorGroupElement);
