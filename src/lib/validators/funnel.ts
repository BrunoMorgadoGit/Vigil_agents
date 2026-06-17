import { FunnelStage } from "@prisma/client";
import { z } from "zod";

export const funnelTransitionSchema = z.object({
  leadId: z.string().min(1, "leadId e obrigatorio."),
  nextStage: z.nativeEnum(FunnelStage, { errorMap: () => ({ message: "Estagio do funil invalido." }) }),
  reason: z.string().max(500).optional()
});

export type FunnelTransitionInput = z.infer<typeof funnelTransitionSchema>;
