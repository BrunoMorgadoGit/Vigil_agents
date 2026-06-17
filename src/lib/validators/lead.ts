import { z } from "zod";
import { INTEREST_AREAS } from "@/constants/interestAreas";

export const leadCaptureSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  jobTitle: z.string().trim().min(2).max(120),
  companyName: z.string().trim().min(2).max(140),
  linkedinUrl: z.string().trim().url().optional().or(z.literal("")),
  interestArea: z.enum(INTEREST_AREAS),
  consentStatus: z.literal("GRANTED")
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;

export const leadUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).nullable().optional().or(z.literal("")),
  jobTitle: z.string().trim().min(2).max(120).optional(),
  companyName: z.string().trim().min(2).max(140).optional(),
  linkedinUrl: z.string().trim().url().nullable().optional().or(z.literal("")),
  interestArea: z.enum(INTEREST_AREAS).optional()
});

export type LeadUpdateInput = z.infer<typeof leadUpdateSchema>;
