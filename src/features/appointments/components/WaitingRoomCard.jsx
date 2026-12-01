import Card, { CardHeader } from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { DEMO_TODAY } from '@/constants/demo'
import { waitMinutes } from '../utils/scheduling'

const waitColor = (minutes) => (minutes >= 10 ? 'text-danger-strong' : minutes >= 5 ? 'text-warning-strong' : 'text-subtle')

export default function WaitingRoomCard({ appointments, patientById, staffById, departmentById, onSelect }) {
  const waiting = appointments
    .filter((a) => a.date === DEMO_TODAY && a.status === 'checked_in')
    .sort((a, b) => waitMinutes(b) - waitMinutes(a))

  return (
    <Card className="flex flex-col gap-4">
      <CardHeader title="Waiting room" titleAs="h2" />
      {waiting.length === 0 ? (
        <EmptyState title="Nobody is waiting" />
      ) : (
        <ul className="flex flex-col gap-2">
          {waiting.map((a) => {
            const minutes = waitMinutes(a)
            const clinician = staffById.get(a.doctorId)
            return (
              <li key={a.id}>
                <button type="button" onClick={() => onSelect(a)} className="flex w-full items-center justify-between gap-3 rounded-2xl bg-shell px-4 py-3 text-left hover:bg-line">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{patientById.get(a.patientId)?.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {departmentById.get(clinician?.departmentId)?.name}, {clinician?.name}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm font-bold ${waitColor(minutes)}`}>{minutes} min</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
