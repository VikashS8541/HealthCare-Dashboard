const TONES = {
  neutral: 'bg-shell text-subtle',
  accent: 'bg-accent-soft text-accent-strong',
  success: 'bg-success-soft text-success-strong',
  info: 'bg-info-soft text-info-strong',
  warning: 'bg-warning-soft text-warning-strong',
  danger: 'bg-danger-soft text-danger-strong',
}

export default function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${TONES[tone]} ${className}`}>
      {children}
    </span>
  )
}

/** Badge driven by one of the maps in constants/status.js */
export function StatusBadge({ map, value }) {
  const entry = map[value]
  if (!entry) return <Badge>{value}</Badge>
  return <Badge tone={entry.tone}>{entry.label}</Badge>
}
