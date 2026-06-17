import { AGENT_COMMUNICATION_PHASES } from "@/services/AgentOrchestrator";
import { createAgentDraftResponse } from "../../_shared";

type Params = { params: { leadId: string } };

export async function POST(_request: Request, { params }: Params) {
  return createAgentDraftResponse(params.leadId, AGENT_COMMUNICATION_PHASES.POST_EVENT);
}
