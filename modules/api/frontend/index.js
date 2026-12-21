import "./api-editor-group/manager/api-key-manager.js";
import "./api-editor-group/custom_key/custom-key-creator.js";
import "../key/chatgpt/frontend/index.js";
import "../key/gemini/frontend/index.js";
import { registry } from "@modules/registry.js";
import { relayCommandDone } from "@shared/renderer/command-events.js";

relayCommandDone({ module: "api", event: "workbench:credentials-changed" });

async function loadSavedCustomProviders() {
  try {
    const customProviders = await window.api?.providers?.listCustomProviders?.();
    if (!Array.isArray(customProviders)) return;
    for (const provider of customProviders) {
      if (!provider?.id) continue;
      if (!registry.getProviders().some((p) => p.id === provider.id)) {
        registry.registerProvider(provider);
      }
      registry.registerProviderEditorView(provider.id, "api-key-manager");
    }
  } catch (err) {
    console.error("[api/frontend] Failed to load custom providers:", err);
  }
}

loadSavedCustomProviders();