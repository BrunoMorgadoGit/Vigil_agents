import { z } from "zod";

export const agentRecommendationSchema = z.object({
  next_action: z.string().min(3),
  channel: z.enum(["email", "whatsapp", "dashboard"]),
  priority: z.enum(["low", "medium", "high"]),
  lead_score_delta: z.number().int().min(-20).max(30),
  no_show_risk: z.number().int().min(0).max(100),
  personalization_angle: z.string().min(3),
  message: z.string().min(20),
  reasoning_summary: z.string().min(10).max(500)
});
