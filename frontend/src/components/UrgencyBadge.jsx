export default function UrgencyBadge({ urgency }) {
  const config = {
    High:   { bg: 'bg-accent-50 text-accent-700 border border-accent-200',   dot: 'bg-accent-500',   label: 'High Urgency' },
    Medium: { bg: 'bg-amber-50 text-amber-700 border border-amber-200',       dot: 'bg-amber-500',    label: 'Medium Urgency' },
    Low:    { bg: 'bg-sage-50 text-sage-500 border border-sage-200',           dot: 'bg-sage-400',     label: 'Low Urgency' },
  };
  const c = config[urgency] || config.Low;
  return (
    <span className={`badge ${c.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}
