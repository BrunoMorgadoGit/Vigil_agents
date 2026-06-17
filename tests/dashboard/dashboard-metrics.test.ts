import { FunnelStage } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { getDashboardMetrics } from "@/services/DashboardMetricsService";

describe("Dashboard metrics", () => {
  const leads = [
    { funnelStage: FunnelStage.CONFIRMED, noShowRisk: 10, enrichment: {}, meetings: [] },
    { funnelStage: FunnelStage.ATTENDED, noShowRisk: 5, enrichment: {}, meetings: [] },
    { funnelStage: FunnelStage.MEETING_SCHEDULED, noShowRisk: 0, enrichment: {}, meetings: [] },
    { funnelStage: FunnelStage.MEETING_REQUESTED, noShowRisk: 0, enrichment: null, meetings: [] },
    { funnelStage: FunnelStage.HIGH_NO_SHOW_RISK, noShowRisk: 80, enrichment: null, meetings: [] }
  ];

  it("calcula total de leads", () => {
    expect(getDashboardMetrics(leads, 2).total).toBe(5);
  });

  it("calcula confirmados (incluindo estados posteriores)", () => {
    // CONFIRMED, ATTENDED, MEETING_SCHEDULED, MEETING_REQUESTED
    expect(getDashboardMetrics(leads, 2).confirmed).toBe(4);
  });

  it("calcula presentes (incluindo estados posteriores)", () => {
    // ATTENDED, MEETING_SCHEDULED, MEETING_REQUESTED
    expect(getDashboardMetrics(leads, 2).attended).toBe(3);
  });

  it("calcula reunioes agendadas", () => {
    expect(getDashboardMetrics(leads, 2).meetingScheduled).toBe(1);
  });

  it("calcula taxa de confirmacao sobre o total", () => {
    // 4 / 5 = 80%
    expect(getDashboardMetrics(leads, 2).confirmationRate).toBe(80);
  });

  it("calcula taxa de conversao para reuniao", () => {
    // (REQUESTED + SCHEDULED) / 5 = 40%
    expect(getDashboardMetrics(leads, 2).meetingConversionRate).toBe(40);
  });
});
