// preview.template.js
import { html, nothing } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import checkIcon from "lucide-static/icons/check.svg?raw";
import xIcon from "lucide-static/icons/x.svg?raw";
import styles from "./preview.css?inline";

export function previewTemplate(host) {
  if (!host.isOpen) return nothing;
  return html`
    <style>${styles}</style>
    <div class="backdrop" @click=${host.handleBackdrop}>
      <div class="dialog" @click=${(e) => e.stopPropagation()}>
        <div class="header">
          <span>AI Code Preview</span>
          <div class="actions">
            <button type="button" @click=${() => host.resolve(false)}>
              ${unsafeSVG(xIcon)} Reject
            </button>
            <button
              type="button"
              class="accept"
              @click=${() => host.resolve(true)}
            >
              ${unsafeSVG(checkIcon)} Accept
            </button>
          </div>
        </div>
        <div id="diff-mount"></div>
      </div>
    </div>
  `;
}
