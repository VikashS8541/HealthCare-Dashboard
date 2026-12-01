import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '@/components/ui/Avatar'
import BarcodeMeter from '@/components/ui/BarcodeMeter'
import Card, { ArrowLink, CardHeader } from '@/components/ui/Card'
import { DEMO_NOW_TIME, DEMO_TODAY, ROOMS_TOTAL } from '@/constants/demo'
import { formatDate, lastDates, weekdayNumber } from '@/utils/date'

export default function ClinicScheduleCard({ appointments, patientById, roomsInUse, site }) {
  const days = useMemo(() => lastDates(DEMO_TODAY, 7), [])
  const [selected, setSelected] = useState(DEMO_TODAY)

  const slots = useMemo(() => {
    const times = appointments
      .filter((a) => a.date === selected && a.status !== 'cancelled' && a.status !== 'no_show')
      .filter((a) => selected !== DEMO_TODAY || a.time >= '10:00')
      .map((a) => a.time)
    return [...new Set(times)].sort().slice(0, 8)
  }, [appointments, selected])

  // Today: live room status. Any other day: how many visits are done vs still booked.
  const isToday = selected === DEMO_TODAY
  const live = appointments.filter((a) => a.date === selected && a.status !== 'cancelled' && a.status !== 'no_show')
  const consulting = live.filter((a) => (isToday ? a.status === 'in_consultation' : a.status === 'completed'))
  const waiting = live.filter((a) => (isToday ? a.status === 'checked_in' : ['scheduled', 'confirmed'].includes(a.status)))
  const leftLabel = isToday ? 'in consultation' : 'completed'
  const rightLabel = isToday ? 'waiting' : 'booked'
  const share = consulting.length + waiting.length === 0 ? 0 : (consulting.length / (consulting.length + waiting.length)) * 100

  const faces = (list) =>
    list.slice(0, 3).map((a) => <Avatar key={a.id} name={patientById.get(a.patientId)?.name ?? '?'} size="sm" className="-mr-2 ring-2 ring-surface" />)

  return (
    <Card className="flex flex-col gap-6">
      <CardHeader title="Clinic schedule" action={<ArrowLink to="/appointments" label="Open full schedule" />} />

      <div className="flex gap-5 border-b border-line pb-4">
        <div className="flex-1">
          <div className="text-[28px] font-semibold tracking-tight">
            {roomsInUse} / {ROOMS_TOTAL}
          </div>
          <div className="text-sm text-muted">Rooms in use</div>
        </div>
        <div className="flex-[1.4]">
          <div className="text-xl font-semibold tracking-tight">{site.street}</div>
          <div className="text-sm text-muted">{site.name}</div>
        </div>
      </div>

      <div>
        <div className="mb-3.5 text-[22px] font-semibold">{formatDate(selected, 'MMMM')}</div>
        <div className="grid grid-cols-7 gap-2">
          {days.map((date) => {
            const weekend = [0, 6].includes(weekdayNumber(date))
            const isSelected = date === selected
            return (
              <button
                key={date}
                type="button"
                aria-label={`${formatDate(date, 'd MMMM')}${isSelected ? ', selected' : ''}`}
                aria-pressed={isSelected}
                onClick={() => setSelected(date)}
                className={`aspect-square min-w-9 rounded-full text-sm font-bold ${
                  isSelected ? 'bg-ink text-surface' : weekend ? 'bg-shell text-ink' : 'bg-accent-soft text-ink hover:bg-accent-tint'
                }`}
              >
                {formatDate(date, 'd')}
              </button>
            )
          })}
        </div>
      </div>

      {slots.length === 0 ? (
        <p className="text-sm text-muted">No visits booked for this day.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2.5">
          {slots.map((time, i) => (
            <Link
              key={time}
              to={`/appointments?date=${selected}`}
              className={`flex min-h-12 items-center justify-center rounded-full text-sm font-semibold ${
                i === 0 ? 'bg-ink text-surface' : 'bg-shell text-ink hover:bg-line'
              }`}
            >
              {time}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-4">
        <BarcodeMeter value={share} tone="accent" height={34} label={`${consulting.length} ${leftLabel}, ${waiting.length} ${rightLabel}`} />
        <div className="flex justify-between gap-4">
          <div className="flex-1">
            <div className="text-[15px] font-bold">{consulting.length} {leftLabel}</div>
            <div className="mt-2.5 flex pl-2">{faces(consulting)}</div>
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-bold">{waiting.length} {rightLabel}</div>
            <div className="mt-2.5 flex pl-2">{faces(waiting)}</div>
          </div>
        </div>
        <p className="text-xs text-muted">Demo clock: {DEMO_NOW_TIME} on {formatDate(DEMO_TODAY)}</p>
      </div>
    </Card>
  )
}
