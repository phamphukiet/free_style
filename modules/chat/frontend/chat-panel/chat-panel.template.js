// chat-panel.template.js
import { html } from "lit";
import { headerTemplate } from "./partial/template/header.template.js";
import { sessionTemplate } from "./partial/template/session.template.js";
import { metricsTemplate } from "./partial/template/metrics.template.js";
import { messagesTemplate } from "./partial/template/messages.template.js";
import { composerTemplate } from "./partial/template/composer.template.js";

export function chatPanelTemplate(host) {
  return html`
    <!-- ===== HEADER ===== -->
    ${headerTemplate(host)}

    <!-- ===== SESSION BAR ===== -->
    ${sessionTemplate(host)}

    <!-- ===== METRICS BARS ===== -->
    ${metricsTemplate(host)}

    <!-- ===== MESSAGES ===== -->
    ${messagesTemplate(host)}

    <!-- ===== INPUT ===== -->
    ${composerTemplate(host)}
  `;
}
