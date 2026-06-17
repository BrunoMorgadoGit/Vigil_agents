import { FunnelStage, MeetingStatus } from "@prisma/client";

type MetricLead = {
  funnelStage: FunnelStage;
  noShowRisk: number;
  enrichment: unknown | null;
  meetings: { status: MeetingStatus }[];
};

function percentage(part: number, total: number) {
  if (total === 0) return 0;
  return Math.round((part / total) * 100);
}

const ENRICHED_STAGES: FunnelStage[] = [
  FunnelStage.ENRICHED,
  FunnelStage.PRE_EVENT_SEQUENCE,
  FunnelStage.CONFIRMED,
  FunnelStage.HIGH_NO_SHOW_RISK,
  FunnelStage.ATTENDED,
  FunnelStage.POST_EVENT_FOLLOWUP,
  FunnelStage.MEETING_REQUESTED,
  FunnelStage.MEETING_SCHEDULED
];

const CONFIRMED_STAGES: FunnelStage[] = [
  FunnelStage.CONFIRMED,
  FunnelStage.ATTENDED,
  FunnelStage.POST_EVENT_FOLLOWUP,
  FunnelStage.MEETING_REQUESTED,
  FunnelStage.MEETING_SCHEDULED
];

const ATTENDED_STAGES: FunnelStage[] = [
  FunnelStage.ATTENDED,
  FunnelStage.POST_EVENT_FOLLOWUP,
  FunnelStage.MEETING_REQUESTED,
  FunnelStage.MEETING_SCHEDULED
];

const MEETING_STAGES: FunnelStage[] = [
  FunnelStage.MEETING_REQUESTED,
  FunnelStage.MEETING_SCHEDULED
];

export function getDashboardMetrics(leads: MetricLead[], followupsCount: number) {
  const total = leads.length;

  const enriched = leads.filter(
    (l) => l.enrichment !== null || ENRICHED_STAGES.includes(l.funnelStage)
  ).length;

  const confirmed = leads.filter((l) => CONFIRMED_STAGES.includes(l.funnelStage)).length;

  const highRisk = leads.filter(
    (l) => l.noShowRisk >= 70 || l.funnelStage === FunnelStage.HIGH_NO_SHOW_RISK
  ).length;

  const attended = leads.filter((l) => ATTENDED_STAGES.includes(l.funnelStage)).length;

  const meetingRequested = leads.filter(
    (l) => MEETING_STAGES.includes(l.funnelStage) || 
           l.meetings.some(m => ([MeetingStatus.requested, MeetingStatus.scheduled] as MeetingStatus[]).includes(m.status))
  ).length;

  const meetingScheduled = leads.filter(
    (l) => l.funnelStage === FunnelStage.MEETING_SCHEDULED || 
           l.meetings.some(m => m.status === MeetingStatus.scheduled)
  ).length;

  const totalMeetingInterest = leads.filter(
    (l) => MEETING_STAGES.includes(l.funnelStage) || 
           l.meetings.some(m => 
             ([MeetingStatus.requested, MeetingStatus.scheduled] as MeetingStatus[]).includes(m.status)
           )
  ).length;

  return {
    total,
    enriched,
    confirmed,
    highRisk,
    attended,
    followups: followupsCount,
    meetingRequested,
    meetingScheduled,
    confirmationRate: percentage(confirmed, total),
    meetingConversionRate: percentage(totalMeetingInterest, total)
  };
}
