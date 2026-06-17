import { AgentRecommendation } from "@/types/agent";

export type LLMProviderName = "mock" | "openai" | "anthropic";

export type LLMGatewayInput = {
  prompt: string;
  fallback: AgentRecommendation;
};

export type LLMProviderResponse = {
  content: string;
  modelUsed: string;
};

export interface BaseLLMProvider {
  readonly name: LLMProviderName;
  readonly model: string;
  isConfigured(): boolean;
  generate(input: LLMGatewayInput): Promise<LLMProviderResponse>;
}
