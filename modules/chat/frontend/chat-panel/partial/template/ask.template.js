// ask.template.js
// Buttons of a pending question. Only the last assistant message can still be answered:
// the backend keeps one step per session and drops it on the next message.
import { html } from "lit";

export function askTemplate({ message, host, isLast }) {
  const options = message.ask?.options ?? [];
  if (!isLast || host.sending || options.length === 0) return "";
  return html`
    <div class="chat-ask">
      ${options.map(
        (option) => html`
          <button class="chat-ask-btn" @click=${() => host.handleSend(option)}>
            ${option.label}
          </button>
        `,
      )}
    </div>
  `;
}
