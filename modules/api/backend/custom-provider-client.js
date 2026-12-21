// custom-provider-client.js
// Generic client adapters for dynamically detected or custom-configured providers.

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || "").replace(/\/+$/, "");
}

function createOpenAICompatClient({ baseUrl, defaultModel = "" }) {
  const root = normalizeBaseUrl(baseUrl);

  async function chatCompletion({ apiKey, message, model, systemPrompt = "" }) {
    const messages = systemPrompt
      ? [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ]
      : [{ role: "user", content: message }];

    const response = await fetch(`${root}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model: model || defaultModel, messages }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(
        err?.error?.message || `API error (${response.status})`,
      );
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "(không có phản hồi)";
  }

  async function listModels({ apiKey }) {
    const response = await fetch(`${root}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!response.ok) return [];
    const data = await response.json().catch(() => ({}));
    const list = Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
    return list.map((m) => ({ id: m.id, name: m.name || m.id }));
  }

  return { chatCompletion, listModels };
}

function createAnthropicClient({ baseUrl = "https://api.anthropic.com" }) {
  const root = normalizeBaseUrl(baseUrl);

  async function chatCompletion({
    apiKey,
    message,
    model = "claude-3-5-sonnet-latest",
    systemPrompt = "",
  }) {
    const body = {
      model,
      max_tokens: 4096,
      messages: [{ role: "user", content: message }],
    };
    if (systemPrompt) body.system = systemPrompt;

    const response = await fetch(`${root}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(
        err?.error?.message || `Anthropic API error (${response.status})`,
      );
    }

    const data = await response.json();
    const textPart = (data.content || []).find((c) => c.type === "text");
    return textPart?.text || "(không có phản hồi)";
  }

  async function listModels({ apiKey }) {
    const response = await fetch(`${root}/v1/models`, {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
    });
    if (!response.ok) return [];
    const data = await response.json().catch(() => ({}));
    return (data.data || []).map((m) => ({
      id: m.id,
      name: m.display_name || m.id,
    }));
  }

  return { chatCompletion, listModels };
}

function createClientForProvider(provider) {
  if (provider.apiType === "anthropic") {
    return createAnthropicClient({ baseUrl: provider.baseUrl });
  }
  return createOpenAICompatClient({ baseUrl: provider.baseUrl });
}

module.exports = {
  createOpenAICompatClient,
  createAnthropicClient,
  createClientForProvider,
};
