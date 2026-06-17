import { ZodError } from "zod";
import { extractJsonObject, toJsonContent } from "@/lib/llm/json";
import { AnthropicProvider } from "@/lib/llm/providers/AnthropicProvider";
import { MockLLMProvider } from "@/lib/llm/providers/MockLLMProvider";
import { OpenAIProvider } from "@/lib/llm/providers/OpenAIProvider";
import { BaseLLMProvider, LLMGatewayInput, LLMProviderName } from "@/lib/llm/types";
import { agentRecommendationSchema } from "@/lib/validators/agent";
import { LLMGenerationResult } from "@/types/agent";

const PROMPT_VERSION = "vigil-agent-os-v1";
const mockProvider = new MockLLMProvider();

function requestedProviderName(): LLMProviderName {
  const provider = (process.env.LLM_PROVIDER ?? "mock").toLowerCase();

  if (provider === "openai" || provider === "anthropic" || provider === "mock") {
    return provider;
  }

  return "mock";
}

function createProvider(providerName: LLMProviderName): BaseLLMProvider {
  if (providerName === "openai") return new OpenAIProvider();
  if (providerName === "anthropic") return new AnthropicProvider();
  return mockProvider;
}

function parseRecommendation(content: string) {
  return agentRecommendationSchema.parse(extractJsonObject(content));
}

async function generateFallback(input: LLMGatewayInput, providerName: string, modelUsed: string): Promise<LLMGenerationResult> {
  const fallbackResponse = await mockProvider.generate(input);
  const output = agentRecommendationSchema.parse(extractJsonObject(fallbackResponse.content));

  return {
    output,
    modelUsed: `${modelUsed}->${fallbackResponse.modelUsed}`,
    promptVersion: PROMPT_VERSION,
    provider: `${providerName}->${mockProvider.name}`,
    usedFallback: true
  };
}

export class LLMGateway {
  static getProvider() {
    const provider = createProvider(requestedProviderName());

    if (!provider.isConfigured()) {
      return mockProvider;
    }

    return provider;
  }

  static async generateStructuredMessage(input: LLMGatewayInput): Promise<LLMGenerationResult> {
    const provider = this.getProvider();

    try {
      const response = await provider.generate(input);
      const output = parseRecommendation(response.content);

      return {
        output,
        modelUsed: response.modelUsed,
        promptVersion: PROMPT_VERSION,
        provider: provider.name,
        usedFallback: false
      };
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof ZodError) {
        return generateFallback(input, provider.name, provider.model);
      }

      if (provider.name !== mockProvider.name) {
        return generateFallback(input, provider.name, provider.model);
      }

      const safeFallback = agentRecommendationSchema.parse(input.fallback);
      return {
        output: safeFallback,
        modelUsed: mockProvider.model,
        promptVersion: PROMPT_VERSION,
        provider: mockProvider.name,
        usedFallback: true
      };
    }
  }

  static buildJsonInstruction() {
    return [
      "Return only valid JSON with this exact shape:",
      toJsonContent({
        next_action: "string",
        channel: "email | whatsapp | dashboard",
        priority: "low | medium | high",
        lead_score_delta: 0,
        no_show_risk: 0,
        personalization_angle: "string",
        message: "string",
        reasoning_summary: "short audit-safe summary, no chain-of-thought"
      })
    ].join("\n");
  }
}
