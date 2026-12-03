// composer.template.js
import { html } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import sendIcon from "lucide-static/icons/arrow-up.svg?raw";

const isSubmit = (e) => e.key === "Enter" && !e.shiftKey && !e.isComposing;

export function composerTemplate(host) {
  const canSend = host.inputValue.trim() !== "" && !host.sending;
  return html`
    <div class="chat-composer">
      <div class="chat-composer-box">
        <textarea
          class="chat-input"
          rows="2"
          placeholder="Message the agent..."
          .value=${host.inputValue}
          @input=${(e) => (host.inputValue = e.target.value)}
          @keydown=${(e) => {
            if (!isSubmit(e)) return;
            e.preventDefault();
            host.handleSend();
          }}
        ></textarea>
        <div class="chat-composer-bar">
          <span class="chat-composer-hint"
            >Enter to send · Shift+Enter for new line</span
          >
          <button
            class="chat-send-btn"
            title="Send"
            aria-label="Send"
            ?disabled=${!canSend}
            @click=${() => host.handleSend()}
          >
            ${unsafeSVG(sendIcon)}
          </button>
        </div>
      </div>
    </div>
  `;
}
