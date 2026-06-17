export type AgentPriority = "low" | "medium" | "high";
export type AgentChannel = "email" | "whatsapp" | "dashboard";

export type AgentRecommendation = {
  next_action: string;
  channel: AgentChannel;
  priority: AgentPriority;
  lead_score_delta: number;
  no_show_risk: number;
  personalization_angle: string;
  message: string;
  reasoning_summary: string;
};

export type LLMGenerationResult = {
  output: AgentRecommendation;
  modelUsed: string;
  promptVersion: string;
  provider: string;
  usedFallback: boolean;
};
