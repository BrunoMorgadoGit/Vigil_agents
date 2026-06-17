import { InteractionStatus } from "@prisma/client";
import { z } from "zod";

export const interactionUpdateSchema = z.object({
  status: z.nativeEnum(InteractionStatus, {
    errorMap: () => ({ message: "Status de interacao invalido." })
  }),
  messageContent: z.string().min(1).max(10_000).optional()
});

export type InteractionUpdateInput = z.infer<typeof interactionUpdateSchema>;
