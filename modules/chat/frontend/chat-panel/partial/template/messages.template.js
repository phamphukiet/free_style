// messages.template.js
// Toàn bộ vùng tin nhắn: empty state, tin user (text thuần), tin assistant (markdown),
// typing indicator. CSS nạp qua <style> trong template (cùng cách editor-group
// đang làm) nên không phải sửa chat-panel.js.

import { html } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import chatIcon from "lucide-static/icons/message-square.svg?raw";
import messageCss from "../styles/messages.css?inline";
import markdownCss from "../styles/markdown.css?inline";
import codeBlockCss from "../styles/code-block.css?inline";
import { renderMarkdown } from "./markdown.template.js";
import { copyButtonTemplate } from "./copy-button.template.js";
import { typingTemplate } from "./typing.template.js";
import askCss from "../styles/ask.css?inline";
import { askTemplate } from "./ask.template.js";

const STYLES = [messageCss, markdownCss, codeBlockCss, askCss].join("\n");

const EMPTY = html`
  <div class="chat-empty">
    <span class="chat-empty-icon">${unsafeSVG(chatIcon)}</span>
    <span class="chat-empty-title">Bắt đầu trò chuyện</span>
    <span class="chat-empty-hint">Đặt câu hỏi hoặc giao việc cho agent.</span>
  </div>
`;

function messageTemplate({ m, host, isLast }) {
  if (m.role === "user") {
    return html`<div class="chat-message user">${m.content}</div>`;
  }
  return html`
    <div class="chat-message assistant">
      <div class="chat-md">${renderMarkdown(m)}</div>
      ${askTemplate({ message: m, host, isLast })}
      <div class="chat-msg-actions">
        ${copyButtonTemplate(String(m.content ?? ""), "Sao chép phản hồi")}
      </div>
    </div>
  `;
}

export function messagesTemplate(host) {
  return html`
    <style>
      ${STYLES}
    </style>
    <div class="chat-messages" role="log" aria-live="polite">
      ${host.messages.length === 0
        ? EMPTY
        : host.messages.map((m, i) => messageTemplate({ m, host, isLast: i === host.messages.length - 1 }))}
      ${host.sending ? typingTemplate(host) : ""}
    </div>
  `;
}
