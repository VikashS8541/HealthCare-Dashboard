import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Card({ as: Tag = 'section', className = '', children, ...props }) {
  return (
    <Tag className={`min-w-0 rounded-card bg-surface p-5 sm:p-6 ${className}`} {...props}>
      {children}
    </Tag>
  )
}

/** Round arrow link shown in the corner of dashboard cards. */
export function ArrowLink({ to, label }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-shell text-ink hover:bg-line"
    >
      <ArrowUpRight size={18} aria-hidden="true" />
    </Link>
  )
}

export function CardHeader({ title, subtitle, action, titleAs: Title = 'h2' }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Title className="text-2xl font-semibold tracking-tight">{title}</Title>
        {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
      </div>
      {action}
    </div>
  )
}
