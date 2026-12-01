import { StatusBadge } from '@/components/ui/Badge'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { AUDIT_TYPE } from '@/constants/status'
import { formatDate } from '@/utils/date'

export default function RecentActivityCard({ events, staffById }) {
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Recent activity" subtitle="Latest audited actions" action={<ArrowLink to="/access" label="Open audit log" />} />
      <ul className="flex flex-col gap-2">
        {events.slice(0, 6).map((event) => (
          <li key={event.id} className="flex items-start justify-between gap-3 rounded-2xl bg-shell px-3 py-2.5">
            <div className="min-w-0">
              <div className="text-sm">
                <span className="font-bold">{staffById.get(event.actorId)?.name ?? 'Unknown'}</span> {event.text}
              </div>
              <div className="text-[13px] text-muted">{formatDate(event.at.slice(0, 10), 'd MMM')}, {event.at.slice(11)}</div>
            </div>
            <StatusBadge map={AUDIT_TYPE} value={event.type} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
