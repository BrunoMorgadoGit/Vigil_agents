import { MetricCard } from "@/components/ui/MetricCard";
import { getDashboardMetrics } from "@/services/DashboardMetricsService";

export { getDashboardMetrics };

export function DashboardMetrics({
  metrics
}: {
  metrics: ReturnType<typeof getDashboardMetrics>;
}) {
  return (
    <section className="grid metrics-grid" aria-label="Métricas comerciais">
      <MetricCard label="Total de leads" value={metrics.total} description="Base captada" />
      <MetricCard label="Leads enriquecidos" value={metrics.enriched} description="Com perfil estimado" />
      <MetricCard label="Confirmados" value={metrics.confirmed} description="Presença validada" />
      <MetricCard label="Alto risco no-show" value={metrics.highRisk} description="Requer ação" />
      <MetricCard label="Presentes" value={metrics.attended} description="Check-in realizado" />
      <MetricCard label="Follow-ups enviados" value={metrics.followups} description="Pós-evento" />
      <MetricCard label="Reuniões solicitadas" value={metrics.meetingRequested} description="CTA comercial" />
      <MetricCard label="Reuniões agendadas" value={metrics.meetingScheduled} description="Pipeline de vendas" />
      <MetricCard label="Taxa de confirmação" value={metrics.confirmationRate} suffix="%" description="Confirmados sobre o total" />
      <MetricCard
        label="Conversão p/ reunião"
        value={metrics.meetingConversionRate}
        suffix="%"
        description="Solicitadas + agendadas"
      />
    </section>
  );
}
