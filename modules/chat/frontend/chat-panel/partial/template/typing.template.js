// typing.template.js
import { html } from "lit";
import { formatElapsed } from "../send/elapsed-timer.js";

export function typingTemplate(host) {
  return html`
    <div
      class="chat-message assistant chat-typing"
      role="status"
      aria-live="off"
    >
      <span class="chat-dots" aria-hidden="true">
        <span class="chat-dot"></span><span class="chat-dot"></span
        ><span class="chat-dot"></span>
      </span>
      <span class="chat-typing-label">Thinking…</span>
      <span class="chat-typing-time">${formatElapsed(host.elapsedSec)}</span>
    </div>
  `;
}
