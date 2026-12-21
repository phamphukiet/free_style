// provider-detector.js
// Detects which provider an arbitrary API key belongs to:
// 1. Registered built-in/custom providers (e.g., chatgpt, gemini)
// 2. External popular providers not yet in modules/api/key/
// 3. Optional user-supplied OpenAI-compatible baseUrl

const { listCapabilities } = require("../../../shared/core/capability-registry.js");

const PROBE_TIMEOUT_MS = 8000;

const BUILTIN_DISPLAY_NAMES = {
  chatgpt: "ChatGPT (OpenAI)",
  gemini: "Google Gemini",
};

const EXTERNAL_PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    abbr: "CL",
    color: "#d97757",
    baseUrl: "https://api.anthropic.com",
    apiType: "anthropic",
    desc: "Anthropic Claude models",
    tags: ["chat", "reasoning", "claude"],
    prefix: "sk-ant-",
    validateUrl: "https://api.anthropic.com/v1/models",
    headers: (key) => ({
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    }),
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    abbr: "OR",
    color: "#6467f2",
    baseUrl: "https://openrouter.ai/api/v1",
    apiType: "openai-compatible",
    desc: "Unified API for multiple AI models",
    tags: ["multi-model", "chat"],
    prefix: "sk-or-",
    validateUrl: "https://openrouter.ai/api/v1/auth/key",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  {
    id: "groq",
    name: "Groq",
    abbr: "GQ",
    color: "#f55036",
    baseUrl: "https://api.groq.com/openai/v1",
    apiType: "openai-compatible",
    desc: "Ultra-fast inference API",
    tags: ["fast", "chat"],
    prefix: "gsk_",
    validateUrl: "https://api.groq.com/openai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  {
    id: "xai",
    name: "xAI (Grok)",
    abbr: "XA",
    color: "#111111",
    baseUrl: "https://api.x.ai/v1",
    apiType: "openai-compatible",
    desc: "xAI Grok models",
    tags: ["chat", "grok"],
    prefix: "xai-",
    validateUrl: "https://api.x.ai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    abbr: "DS",
    color: "#4d6bfe",
    baseUrl: "https://api.deepseek.com/v1",
    apiType: "openai-compatible",
    desc: "DeepSeek reasoning and chat models",
    tags: ["chat", "reasoning"],
    validateUrl: "https://api.deepseek.com/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  {
    id: "mistral",
    name: "Mistral AI",
    abbr: "MS",
    color: "#ff7000",
    baseUrl: "https://api.mistral.ai/v1",
    apiType: "openai-compatible",
    desc: "Mistral AI models",
    tags: ["chat", "code"],
    validateUrl: "https://api.mistral.ai/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
  {
    id: "together",
    name: "Together AI",
    abbr: "TG",
    color: "#0f62fe",
    baseUrl: "https://api.together.xyz/v1",
    apiType: "openai-compatible",
    desc: "Open-source model inference",
    tags: ["chat", "open-source"],
    validateUrl: "https://api.together.xyz/v1/models",
    headers: (key) => ({ Authorization: `Bearer ${key}` }),
  },
];

async function probeEndpoint(url, headers) {
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function orderRegisteredProviders(providers, apiKey) {
  const isGeminiHint = apiKey.startsWith("AIza");
  const isOpenAIHint =
    apiKey.startsWith("sk-") &&
    !apiKey.startsWith("sk-ant-") &&
    !apiKey.startsWith("sk-or-");

  return [...providers].sort((a, b) => {
    const score = (p) => {
      if (isGeminiHint && p.id === "gemini") return -2;
      if (isOpenAIHint && p.id === "chatgpt") return -2;
      return 0;
    };
    return score(a) - score(b);
  });
}

async function detectCustomBaseUrl(apiKey, baseUrl) {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  const candidates = clean.endsWith("/v1") ? [clean] : [`${clean}/v1`, clean];

  for (const candidateBase of candidates) {
    const ok = await probeEndpoint(`${candidateBase}/models`, {
      Authorization: `Bearer ${apiKey}`,
    });
    if (ok) {
      let hostName = "Custom Provider";
      let id = `custom-${Date.now()}`;
      try {
        const parsed = new URL(candidateBase);
        hostName = parsed.hostname;
        id = `custom-${parsed.hostname.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
      } catch {
        // fallback id/name
      }
      return {
        success: true,
        providerId: id,
        providerName: hostName,
        abbr: hostName.slice(0, 2).toUpperCase(),
        color: "#6366f1",
        baseUrl: candidateBase,
        apiType: "openai-compatible",
        desc: `OpenAI-compatible endpoint (${candidateBase})`,
        tags: ["custom", "chat"],
        isCustom: true,
      };
    }
  }
  return {
    success: false,
    message: "Key can't be used at the specified Base URL.",
  };
}

async function detectProvider({ apiKey, baseUrl = "" }) {
  const key = String(apiKey || "").trim();
  if (!key) {
    return { success: false, message: "Please enter an API Key." };
  }

  if (baseUrl && baseUrl.trim()) {
    return detectCustomBaseUrl(key, baseUrl);
  }

  // 1. Check registered providers (chatgpt, gemini, and any saved custom providers)
  const registered = orderRegisteredProviders(
    listCapabilities({ kind: "provider" }),
    key,
  );

  for (const provider of registered) {
    if (typeof provider.validate !== "function") continue;
    try {
      const result = await provider.validate(key);
      if (result && result.success) {
        return {
          success: true,
          providerId: provider.id,
          providerName: BUILTIN_DISPLAY_NAMES[provider.id] || provider.id,
          isCustom: false,
        };
      }
    } catch {
      // continue trying other providers
    }
  }

  // 2. Probe external providers not yet in modules/api/key/
  const orderedExternal = [...EXTERNAL_PROVIDERS].sort((a, b) => {
    const aMatch = a.prefix && key.startsWith(a.prefix) ? -1 : 0;
    const bMatch = b.prefix && key.startsWith(b.prefix) ? -1 : 0;
    return aMatch - bMatch;
  });

  // Check prefix-matched provider(s) first, then probe the rest concurrently
  const prefixMatched = orderedExternal.filter(
    (p) => p.prefix && key.startsWith(p.prefix),
  );
  const others = orderedExternal.filter(
    (p) => !(p.prefix && key.startsWith(p.prefix)),
  );

  for (const ext of prefixMatched) {
    if (await probeEndpoint(ext.validateUrl, ext.headers(key))) {
      return {
        success: true,
        providerId: ext.id,
        providerName: ext.name,
        abbr: ext.abbr,
        color: ext.color,
        baseUrl: ext.baseUrl,
        apiType: ext.apiType,
        desc: ext.desc,
        tags: ext.tags,
        isCustom: true,
      };
    }
  }

  const probeResults = await Promise.all(
    others.map(async (ext) => ({
      ext,
      ok: await probeEndpoint(ext.validateUrl, ext.headers(key)),
    })),
  );

  const matched = probeResults.find((r) => r.ok)?.ext;
  if (matched) {
    return {
      success: true,
      providerId: matched.id,
      providerName: matched.name,
      abbr: matched.abbr,
      color: matched.color,
      baseUrl: matched.baseUrl,
      apiType: matched.apiType,
      desc: matched.desc,
      tags: matched.tags,
      isCustom: true,
    };
  }

  return {
    success: false,
    message: "Key can't be used (invalid key or unsupported provider).",
  };
}

module.exports = { detectProvider };
