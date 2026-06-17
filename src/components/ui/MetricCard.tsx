export function MetricCard({
  label,
  value,
  suffix,
  description
}: {
  label: string;
  value: string | number;
  suffix?: string;
  description?: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">
        {value}
        {suffix ? <span className="muted"> {suffix}</span> : null}
      </div>
      {description ? <div className="metric-description">{description}</div> : null}
    </div>
  );
}
