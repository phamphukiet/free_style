import { LitElement } from "lit";
import { customKeyCreatorTemplate } from "./custom-key-creator.template.js";
import { registry } from "../../../../registry.js";

class CustomKeyCreatorElement extends LitElement {
  static properties = {
    keyName: { state: true },
    keyValue: { state: true },
    baseUrl: { state: true },
    isValidating: { state: true },
    statusMessage: { state: true },
    statusType: { state: true }, // 'success' | 'error' | ''
    detectedProvider: { state: true },
  };

  constructor() {
    super();
    this.keyName = "";
    this.keyValue = "";
    this.baseUrl = "";
    this.isValidating = false;
    this.statusMessage = "";
    this.statusType = "";
    this.detectedProvider = null;
  }

  handleNameInput(e) {
    this.keyName = e.target.value;
  }

  handleKeyInput(e) {
    this.keyValue = e.target.value;
  }

  handleBaseUrlInput(e) {
    this.baseUrl = e.target.value;
  }

  async handleSave() {
    const trimmedKey = this.keyValue.trim();
    if (!trimmedKey) {
      this.statusMessage = "Please enter an API Key.";
      this.statusType = "error";
      return;
    }

    this.isValidating = true;
    this.detectedProvider = null;
    this.statusMessage = "Testing API Key and detecting provider...";
    this.statusType = "";

    try {
      const response = await window.api.providers.detectKey(
        trimmedKey,
        this.baseUrl.trim(),
      );

      if (!response || !response.success) {
        this.statusMessage =
          response?.message || "Key can't be used.";
        this.statusType = "error";
        this.isValidating = false;
        return;
      }

      this.detectedProvider = response;
      const providerLabel = response.providerName || response.providerId;
      this.statusMessage = `Detected provider: ${providerLabel}. Saving key...`;
      this.statusType = "success";

      if (response.isCustom) {
        const savedProvider = await window.api.providers.saveCustomProvider({
          id: response.providerId,
          name: response.providerName,
          abbr: response.abbr,
          color: response.color,
          baseUrl: response.baseUrl,
          apiType: response.apiType,
          desc: response.desc,
          tags: response.tags,
        });

        const exists = registry
          .getProviders()
          .some((p) => p.id === savedProvider.id);
        if (!exists) {
          registry.registerProvider(savedProvider);
        }
        registry.registerProviderEditorView(savedProvider.id, "api-key-manager");
      }

      const finalName = this.keyName.trim() || `${providerLabel} Key`;
      const saved = await window.api.credentials.save(response.providerId, {
        name: finalName,
        value: trimmedKey,
      });

      if (saved) {
        window.dispatchEvent(new CustomEvent("workbench:credentials-changed"));
        this.dispatchEvent(
          new CustomEvent("created", {
            detail: {
              providerId: response.providerId,
              providerName: providerLabel,
            },
          }),
        );
      } else {
        this.statusMessage = "Failed to save key to credentials store.";
        this.statusType = "error";
        this.isValidating = false;
      }
    } catch (error) {
      this.statusMessage = "Connection error while testing API Key.";
      this.statusType = "error";
      this.isValidating = false;
    }
  }

  handleCancel() {
    this.dispatchEvent(new CustomEvent("cancel"));
  }

  render() {
    return customKeyCreatorTemplate(this);
  }
}

customElements.define("custom-key-creator", CustomKeyCreatorElement);
