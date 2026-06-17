import { toJsonContent } from "@/lib/llm/json";
import { BaseLLMProvider, LLMGatewayInput } from "@/lib/llm/types";

export class MockLLMProvider implements BaseLLMProvider {
  readonly name = "mock" as const;
  readonly model = "mock-local-rules";

  isConfigured() {
    return true;
  }

  async generate(input: LLMGatewayInput) {
    return {
      content: toJsonContent(input.fallback),
      modelUsed: this.model
    };
  }
}
