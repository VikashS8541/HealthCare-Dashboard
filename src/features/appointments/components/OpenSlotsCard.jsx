import { useMemo } from 'react'
import Button from '@/components/ui/Button'
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { isClinician } from '@/features/staff/utils/staffUtils'
import { formatDate } from '@/utils/date'
import { openSlots } from '../utils/scheduling'

/** The next free slots across all clinicians, with a Book button. */
export default function OpenSlotsCard({ appointments, staff, departmentById, date, canBook, onBook }) {
  const isToday = date === DEMO_TODAY
  const slots = useMemo(() => {
    const found = []
    staff.filter(isClinician).forEach((clinician) => {
      openSlots(appointments, clinician, date).forEach((time) => {
        if (!isToday || time >= '14:00') found.push({ time, clinician })
      })
    })
    // Skip slots that have already passed on the demo day.
    return found.filter((s) => !isToday || s.time > DEMO_NOW_TIME).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 4)
  }, [appointments, staff, date, isToday])

  return (
    <section className="flex flex-col gap-3 rounded-card bg-accent-soft p-5 sm:p-6">
      <h2 className="text-2xl font-semibold tracking-tight">{isToday ? 'Open slots this afternoon' : `Open slots, ${formatDate(date, 'd MMM')}`}</h2>
      {slots.length === 0 && <p className="text-sm text-subtle">No free slots found.</p>}
      <ul className="flex flex-col gap-3">
        {slots.map(({ time, clinician }) => (
          <li key={`${clinician.id}-${time}`} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-bold">{time}</div>
              <div className="truncate text-xs text-subtle">
                {clinician.name}, {departmentById.get(clinician.departmentId)?.name}
              </div>
            </div>
            {canBook && (
              <Button variant="dark" size="sm" aria-label={`Book ${time} with ${clinician.name}`} onClick={() => onBook({ doctorId: clinician.id, date, time })}>
                Book
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
