// scope.js
// <contrib-scope host="ed-tree-item">: A đặt 1 lần trong template. Báo cho contribution host
// biết root (shadow root hoặc document) cần nhận stylesheet của host này.

import { addRoot, removeRoot } from "./sheet.js";

class ContribScopeElement extends HTMLElement {
  connectedCallback() {
    this.style.display = "none";
    this.scopeHost = this.getAttribute("host");
    this.scopeRoot = this.getRootNode();
    addRoot({ host: this.scopeHost, root: this.scopeRoot });
  }

  disconnectedCallback() {
    removeRoot({ host: this.scopeHost, root: this.scopeRoot });
  }
}

customElements.define("contrib-scope", ContribScopeElement);
