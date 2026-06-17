import { NextResponse } from "next/server";
import { z } from "zod";
import { AGENT_COMMUNICATION_PHASES } from "@/services/AgentOrchestrator";
import { createAgentDraftResponse } from "./_shared";

const schema = z.object({
  leadId: z.string().min(1),
  phase: z.enum(["pre_event", "post_event"]).default("pre_event")
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  return createAgentDraftResponse(
    parsed.data.leadId,
    parsed.data.phase === "post_event" ? AGENT_COMMUNICATION_PHASES.POST_EVENT : AGENT_COMMUNICATION_PHASES.PRE_EVENT
  );
}
