import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Textarea from '@/components/ui/Textarea'
import { usePatientAccess } from '@/features/patients/hooks/usePatientAccess'
import { isClinician } from '@/features/staff/utils/staffUtils'
import * as entities from '@/hooks/useEntities'
import { useLookups } from '@/hooks/useLookups'
import { useToast } from '@/hooks/useToast'
import { useAudit } from '@/hooks/useAudit'
import { today } from '@/utils/date'
import { buildAppointmentSchema } from '../utils/appointmentSchema'
import { DURATION_OPTIONS, openSlots } from '../utils/scheduling'

const MODES = {
  create: { submit: 'Book appointment', done: 'Appointment booked' },
  edit: { submit: 'Save changes', done: 'Appointment updated' },
  reschedule: { submit: 'Reschedule', done: 'Appointment rescheduled' },
}

/**
 * One form for three jobs. In `reschedule` mode only the date/time/duration are editable.
 * `defaults` pre-fills a new booking (e.g. from an open slot).
 */
export default function AppointmentForm({ mode = 'create', appointment = null, defaults = {}, onDone }) {
  const toast = useToast()
  const audit = useAudit()
  const { staffById, patientById } = useLookups()
  const { visiblePatients } = usePatientAccess()
  const appointmentsQuery = entities.appointments.useList()
  const createMutation = entities.appointments.useCreate()
  const updateMutation = entities.appointments.useUpdate()

  const appointments = useMemo(() => appointmentsQuery.data ?? [], [appointmentsQuery.data])
  const lockPeople = mode === 'reschedule'

  const schema = useMemo(
    () => buildAppointmentSchema({ appointments, staffById, patientById, editing: appointment, today: today() }),
    [appointments, staffById, patientById, appointment],
  )

  const {
    register,
    handleSubmit,
    control,
    trigger,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      patientId: appointment?.patientId ?? defaults.patientId ?? '',
      doctorId: appointment?.doctorId ?? defaults.doctorId ?? '',
      date: appointment?.date ?? defaults.date ?? today(),
      time: appointment?.time ?? defaults.time ?? '',
      duration: appointment?.duration ?? 30,
      reason: appointment?.reason ?? '',
      notes: appointment?.notes ?? '',
    },
  })

  // Check conflicts while the user types: as soon as clinician, date and time are filled in,
  // re-run the clinician/date/time rules whenever any value that affects them changes.
  const [patientId, doctorId, date, time, duration] = useWatch({ control, name: ['patientId', 'doctorId', 'date', 'time', 'duration'] })
  useEffect(() => {
    if (doctorId && date && time) trigger(['doctorId', 'date', 'time'])
  }, [patientId, doctorId, date, time, duration, trigger])

  // Free start times offered as one-click buttons whenever the chosen time is rejected.
  const suggestions =
    errors.time && staffById.get(doctorId) && date ? openSlots(appointments, staffById.get(doctorId), date, Number(duration) || 30).slice(0, 5) : []

  const patientOptions = visiblePatients
    .filter((p) => p.status === 'active' || p.id === appointment?.patientId)
    .map((p) => ({ value: p.id, label: `${p.name} (MRN ${p.mrn})` }))
  const clinicianOptions = [...staffById.values()]
    .filter((s) => isClinician(s) && s.status === 'active' && (!s.onLeave || s.id === appointment?.doctorId))
    .map((s) => ({ value: s.id, label: `${s.name}, ${s.title}` }))

  const onSubmit = async (values) => {
    const data = { ...values, duration: Number(values.duration), notes: values.notes ?? '' }
    try {
      if (mode === 'create') {
        await createMutation.mutateAsync({ ...data, status: 'scheduled', checkedInAt: null })
      } else {
        await updateMutation.mutateAsync({ id: appointment.id, changes: data })
      }
      const patientName = patientById.get(values.patientId)?.name
      await audit('edited', `${mode === 'create' ? 'Booked' : mode === 'edit' ? 'Edited' : 'Rescheduled'} an appointment for ${patientName}`, values.patientId)
      toast.success(MODES[mode].done)
      onDone()
    } catch (error) {
      toast.error(error.message ?? 'Could not save the appointment')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {lockPeople ? (
        // Rescheduling keeps the same patient, clinician and reason (their values come from defaultValues).
        <div className="rounded-2xl bg-shell p-4 text-sm">
          <p className="font-bold">{patientById.get(appointment.patientId)?.name}</p>
          <p className="text-muted">
            {staffById.get(appointment.doctorId)?.name}, {appointment.reason}
          </p>
        </div>
      ) : (
        <>
          <Select label="Patient" required placeholder="Select a patient" options={patientOptions} error={errors.patientId?.message} {...register('patientId')} />
          <Select label="Clinician" required placeholder="Select a clinician" options={clinicianOptions} error={errors.doctorId?.message} {...register('doctorId')} />
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Date" type="date" required error={errors.date?.message} {...register('date')} />
        <Input label="Time" type="time" step={900} required aria-invalid={errors.time ? true : undefined} {...register('time')} />
        <Select label="Duration" options={DURATION_OPTIONS.map((m) => ({ value: m, label: `${m} min` }))} error={errors.duration?.message} {...register('duration')} />
      </div>
      {errors.time && (
        <p role="alert" className="-mt-2 rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {errors.time.message}
        </p>
      )}
      {errors.time && suggestions.length > 0 && (
        <div className="-mt-2 flex flex-wrap items-center gap-2" aria-label="Suggested free times">
          <span className="text-sm text-muted">Free times:</span>
          {suggestions.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setValue('time', slot, { shouldValidate: true, shouldDirty: true })}
              className="rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-bold text-accent-strong hover:bg-accent-tint"
            >
              {slot}
            </button>
          ))}
        </div>
      )}
      {!lockPeople && <Input label="Reason for visit" required error={errors.reason?.message} {...register('reason')} />}
      <Textarea label="Notes" error={errors.notes?.message} {...register('notes')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {MODES[mode].submit}
        </Button>
      </div>
    </form>
  )
}
