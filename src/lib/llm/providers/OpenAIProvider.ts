import { BaseLLMProvider, LLMGatewayInput } from "@/lib/llm/types";

const SYSTEM_PROMPT =
  "You are a B2B revenue orchestration agent. Return only valid JSON matching the requested schema. Do not expose chain-of-thought. Keep reasoning_summary concise and audit-safe.";

export class OpenAIProvider implements BaseLLMProvider {
  readonly name = "openai" as const;
  readonly model = "gpt-4o-mini";

  constructor(private readonly apiKey = process.env.OPENAI_API_KEY) {}

  isConfigured() {
    return Boolean(this.apiKey);
  }

  async generate(input: LLMGatewayInput) {
    if (!this.apiKey) throw new Error("OPENAI_API_KEY is not configured.");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: this.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: input.prompt }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed: ${response.status}`);
    }

    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }>; model?: string };

    return {
      content: data.choices?.[0]?.message?.content ?? "",
      modelUsed: data.model ?? this.model
    };
  }
}
