import { FunnelStage } from "@prisma/client";
import { FUNNEL_STAGE_LABELS } from "@/constants/funnel";

export function StatusPill({ stage }: { stage: FunnelStage }) {
  return <span className="status-pill">{FUNNEL_STAGE_LABELS[stage]}</span>;
}
