// preview.js
// Modal diff preview using Monaco DiffEditor (UC-07).

import { LitElement } from "lit";
import { loadMonaco } from "@shared/renderer/monaco/loader.js";
import { previewTemplate } from "./preview.template.js";

class AutoCompletePreviewElement extends LitElement {
  static properties = { isOpen: { state: true } };

  constructor() {
    super();
    this.isOpen = false;
    this._resolver = null;
    this._diff = null;
    this._models = [];
  }

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener("keydown", this.handleKeydown);
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this.handleKeydown);
    this.cleanupDiff();
    super.disconnectedCallback();
  }

  handleKeydown = (e) => {
    if (this.isOpen && e.key === "Escape") this.resolve(false);
  };

  handleBackdrop = () => this.resolve(false);

  cleanupDiff() {
    try {
      this._diff?.setModel(null);
      this._diff?.dispose();
    } finally {
      this._diff = null;
      this._models.forEach((m) => m.dispose());
      this._models = [];
    }
  }

  resolve(accepted) {
    try {
      this.cleanupDiff();
    } finally {
      this.isOpen = false;
      const fn = this._resolver;
      this._resolver = null;
      fn?.(accepted);
    }
  }

  async open({ original, modified, language }) {
    this.isOpen = true;
    await this.updateComplete;
    const container = this.querySelector("#diff-mount");
    const monaco = await loadMonaco();
    const origModel = monaco.editor.createModel(original, language);
    const modModel = monaco.editor.createModel(modified, language);
    this._models = [origModel, modModel];
    this._diff = monaco.editor.createDiffEditor(container, {
      theme: "vs-dark",
      readOnly: true,
      contextmenu: false,
      automaticLayout: true,
      renderSideBySide: true,
    });
    this._diff.setModel({ original: origModel, modified: modModel });
    return new Promise((res) => {
      this._resolver = res;
    });
  }

  render() {
    return previewTemplate(this);
  }
}

customElements.define(
  "workbench-auto-complete-preview",
  AutoCompletePreviewElement,
);

export function openDiffPreview(args) {
  let el = document.querySelector("workbench-auto-complete-preview");
  if (!el) {
    el = document.createElement("workbench-auto-complete-preview");
    document.body.appendChild(el);
  }
  return el.open(args);
}
