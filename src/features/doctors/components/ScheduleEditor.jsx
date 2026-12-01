import { useState } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import { useAudit } from '@/hooks/useAudit'
import * as entities from '@/hooks/useEntities'
import { useToast } from '@/hooks/useToast'

const WEEK = [
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
  { day: 0, label: 'Sun' },
]

/** Dedicated weekly availability editor: tap days on/off and set the working hours. */
export default function ScheduleEditor({ doctor, onClose }) {
  const toast = useToast()
  const audit = useAudit()
  const update = entities.staff.useUpdate()
  const [days, setDays] = useState(doctor.shiftDays)
  const [start, setStart] = useState(doctor.shiftStart)
  const [end, setEnd] = useState(doctor.shiftEnd)
  const [error, setError] = useState('')

  const toggle = (day) => setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]))

  const save = async () => {
    if (days.length === 0) return setError('Choose at least one working day.')
    if (!start || !end) return setError('Enter both a start and an end time.')
    if (start === end) return setError('The end time must differ from the start time.')
    await update.mutateAsync({ id: doctor.id, changes: { shiftDays: [...days].sort((a, b) => a - b), shiftStart: start, shiftEnd: end } })
    await audit('edited', `Changed the availability schedule of ${doctor.name}`)
    toast.success('Schedule updated')
    onClose()
  }

  return (
    <Modal open onClose={onClose} title="Edit availability schedule" description={doctor.name}>
      <div className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-subtle">Working days</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEK.map(({ day, label }) => {
              const on = days.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(day)}
                  className={`rounded-xl py-3 text-xs font-bold ${on ? 'bg-accent-soft text-accent-strong' : 'bg-shell text-muted'}`}
                >
                  {label}
                  <span className="mt-1 block text-[10px] font-medium">{on ? `${start}-${end}` : 'Off'}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Shift starts" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          <Input label="Shift ends" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <p className="text-xs text-muted">Bookings are only allowed inside these hours. Existing appointments are not moved.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={update.isPending}>
            Save schedule
          </Button>
        </div>
      </div>
    </Modal>
  )
}
