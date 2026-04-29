const DEFAULT_TIMEOUT_MS = 45000;

export function createModelClientFromEnv() {
  const provider = (process.env.LLM_PROVIDER || "mock").trim().toLowerCase();

  if (provider === "openai-compatible") {
    return new OpenAICompatibleClient({
      apiKey: process.env.LLM_API_KEY || "",
      baseUrl: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
      model: process.env.LLM_MODEL || "gpt-4.1-mini"
    });
  }

  return new MockClient();
}

class MockClient {
  constructor() {
    this.name = "mock";
    this.isRemote = false;
  }

  async generate() {
    return null;
  }
}

class OpenAICompatibleClient {
  constructor({ apiKey, baseUrl, model }) {
    this.name = model;
    this.isRemote = true;
    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
  }

  async generate({ systemPrompt, userPrompt, temperature = 0.8 }) {
    if (!this.apiKey) {
      throw new Error("LLM_API_KEY is required when LLM_PROVIDER=openai-compatible");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          temperature,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`LLM request failed: ${response.status} ${errorText}`);
      }

      const payload = await response.json();
      return payload.choices?.[0]?.message?.content?.trim() || null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
