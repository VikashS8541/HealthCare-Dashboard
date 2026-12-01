import { Inbox } from 'lucide-react'

export default function EmptyState({ title = 'Nothing to show', description, action }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-shell px-6 py-10 text-center">
      <Inbox size={28} className="text-muted" aria-hidden="true" />
      <p className="font-bold">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action}
    </div>
  )
}
