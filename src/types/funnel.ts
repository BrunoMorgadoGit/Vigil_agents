import { FunnelStage, Lead } from "@prisma/client";

export type FunnelStageValue = FunnelStage;

export type FunnelTransition = {
  from: FunnelStage;
  to: FunnelStage;
};

export type AdvanceLeadInput = {
  leadId: string;
  nextStage: FunnelStage;
  actor?: string;
  reason?: string;
};

export type FunnelScoreImpact = {
  scoreDelta: number;
  noShowRisk: number;
};

export type FunnelAdvanceResult = Lead & {
  transition: FunnelTransition;
  scoreDelta: number;
};
