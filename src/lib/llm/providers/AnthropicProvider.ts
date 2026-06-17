import { BaseLLMProvider, LLMGatewayInput } from "@/lib/llm/types";

const SYSTEM_PROMPT =
  "You are a B2B revenue orchestration agent. Return only valid JSON matching the requested schema. Do not expose chain-of-thought. Keep reasoning_summary concise and audit-safe.";

export class AnthropicProvider implements BaseLLMProvider {
  readonly name = "anthropic" as const;
  readonly model = "claude-3-5-sonnet-20241022";

  constructor(private readonly apiKey = process.env.ANTHROPIC_API_KEY) {}

  isConfigured() {
    return Boolean(this.apiKey);
  }

  async generate(input: LLMGatewayInput) {
    if (!this.apiKey) throw new Error("ANTHROPIC_API_KEY is not configured.");

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 900,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: input.prompt }]
      })
    });

    if (!response.ok) {
      throw new Error(`Anthropic request failed: ${response.status}`);
    }

    const data = (await response.json()) as { content?: Array<{ text?: string }>; model?: string };

    return {
      content: data.content?.[0]?.text ?? "",
      modelUsed: data.model ?? this.model
    };
  }
}
