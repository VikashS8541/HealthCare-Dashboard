import { DEMO_TODAY } from '@/constants/demo'
import { APPOINTMENT_STATUS } from '@/constants/status'
import { formatDate, weekDates } from '@/utils/date'

const TONE_CLASS = {
  neutral: 'bg-shell text-subtle',
  accent: 'bg-accent-soft text-accent-strong',
  success: 'bg-success-soft text-success-strong',
  info: 'bg-info-soft text-info-strong',
  warning: 'bg-warning-soft text-warning-strong',
  danger: 'bg-danger-soft text-danger-strong line-through',
}

/** Seven-column week view. Click a visit to open its details. */
export default function WeekCalendar({ date, appointments, patientById, onSelectAppointment, onSelectDay }) {
  const days = weekDates(date)

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[900px] grid-cols-7 gap-2" role="grid" aria-label="Week calendar">
        {days.map((day) => {
          const visits = appointments.filter((a) => a.date === day).sort((a, b) => a.time.localeCompare(b.time))
          const isToday = day === DEMO_TODAY
          return (
            <div key={day} role="gridcell" className="flex flex-col gap-1.5 rounded-2xl bg-shell p-2">
              <button
                type="button"
                onClick={() => onSelectDay(day)}
                className={`rounded-xl px-2 py-2 text-left text-sm font-bold ${isToday ? 'bg-ink text-surface' : 'hover:bg-line'}`}
              >
                {formatDate(day, 'EEE d')}
                <span className={`block text-xs font-medium ${isToday ? 'text-surface/70' : 'text-muted'}`}>{visits.length} visits</span>
              </button>
              <div className="flex max-h-[420px] flex-col gap-1 overflow-y-auto">
                {visits.length === 0 && <p className="px-2 py-3 text-xs text-muted">No visits</p>}
                {visits.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectAppointment(a)}
                    title={`${APPOINTMENT_STATUS[a.status].label}: ${a.reason}`}
                    className={`rounded-lg px-2 py-1.5 text-left text-xs font-semibold ${TONE_CLASS[APPOINTMENT_STATUS[a.status].tone]}`}
                  >
                    <span className="block">{a.time}</span>
                    <span className="block truncate font-medium">{patientById.get(a.patientId)?.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
