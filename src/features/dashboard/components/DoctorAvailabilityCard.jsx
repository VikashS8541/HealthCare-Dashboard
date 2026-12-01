import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { formatShift, isDoctor, isOnShift } from '@/features/staff/utils/staffUtils'

function availability(doctor) {
  if (doctor.status !== 'active') return { label: 'Inactive', tone: 'neutral' }
  if (doctor.onLeave) return { label: 'On leave', tone: 'warning' }
  if (isOnShift(doctor)) return { label: 'On shift', tone: 'success' }
  return { label: 'Off shift', tone: 'neutral' }
}

export default function DoctorAvailabilityCard({ staff, departmentById }) {
  const doctors = staff.filter(isDoctor)
  const available = doctors.filter((d) => availability(d).label === 'On shift').length

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Doctor availability" subtitle={`${available} of ${doctors.length} doctors on shift now`} action={<ArrowLink to="/doctors" label="Open doctors" />} />
      <ul className="flex flex-col gap-2">
        {doctors.slice(0, 6).map((doctor) => {
          const status = availability(doctor)
          return (
            <li key={doctor.id} className="flex items-center gap-3 rounded-2xl bg-shell px-3 py-2.5">
              <Avatar name={doctor.name} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{doctor.name}</div>
                <div className="truncate text-[13px] text-muted">
                  {departmentById.get(doctor.departmentId)?.name}, {formatShift(doctor)}
                </div>
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
