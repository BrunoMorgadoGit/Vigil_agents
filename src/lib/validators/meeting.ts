import { MeetingStatus } from "@prisma/client";
import { z } from "zod";

export const meetingCreateSchema = z.object({
  leadId: z.string().min(1, "leadId e obrigatorio."),
  status: z.nativeEnum(MeetingStatus).default("requested"),
  salesOwner: z.string().min(1).max(120).default("Ana Sales"),
  scheduledAt: z.string().datetime({ message: "Data invalida." }).optional(),
  notes: z.string().max(2000).optional()
});

export type MeetingCreateInput = z.infer<typeof meetingCreateSchema>;
