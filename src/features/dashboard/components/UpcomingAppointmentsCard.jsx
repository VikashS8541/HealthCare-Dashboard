import Avatar from '@/components/ui/Avatar'
import { StatusBadge } from '@/components/ui/Badge'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { APPOINTMENT_STATUS } from '@/constants/status'
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { formatDate } from '@/utils/date'

const UPCOMING = ['scheduled', 'confirmed', 'checked_in']

export default function UpcomingAppointmentsCard({ appointments, patientById, staffById }) {
  const upcoming = appointments
    .filter((a) => UPCOMING.includes(a.status) && (a.date > DEMO_TODAY || (a.date === DEMO_TODAY && a.time >= DEMO_NOW_TIME)))
    .slice(0, 6)

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Upcoming appointments" subtitle="Next visits from now" action={<ArrowLink to="/appointments" label="Open appointments" />} />
      {upcoming.length === 0 ? (
        <EmptyState title="No upcoming appointments" />
      ) : (
        <ul className="flex flex-col gap-2">
          {upcoming.map((a) => {
            const patient = patientById.get(a.patientId)
            return (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-shell px-3 py-2.5">
                <Avatar name={patient?.name ?? '?'} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{patient?.name}</div>
                  <div className="truncate text-[13px] text-muted">
                    {a.date === DEMO_TODAY ? 'Today' : formatDate(a.date, 'EEE d MMM')}, {a.time} with {staffById.get(a.doctorId)?.name}
                  </div>
                </div>
                <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
