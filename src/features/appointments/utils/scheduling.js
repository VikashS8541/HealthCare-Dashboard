import { DEMO_NOW_TIME } from '@/constants/demo'
import { ACTIVE_APPOINTMENT_STATUSES } from '@/constants/status'
import { weekdayNumber } from '@/utils/date'
import { timesOverlap, toHhmm, toMinutes } from '@/utils/time'

const SLOT_MINUTES = 30
export const DURATION_OPTIONS = [15, 30, 45, 60]

const isActive = (appointment) => ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)

/**
 * Finds an existing appointment that clashes with `candidate`.
 * A clash is an overlap for the same clinician OR the same patient.
 * `candidate.id` (when editing/rescheduling) is ignored so a visit never clashes with itself.
 * Returns { appointment, reason: 'clinician' | 'patient' } or null.
 */
export function findConflict(appointments, candidate) {
  for (const existing of appointments) {
    if (existing.id === candidate.id || !isActive(existing) || existing.date !== candidate.date) continue
    if (!timesOverlap(existing.time, existing.duration, candidate.time, candidate.duration)) continue
    if (existing.doctorId === candidate.doctorId) return { appointment: existing, reason: 'clinician' }
    if (existing.patientId === candidate.patientId) return { appointment: existing, reason: 'patient' }
  }
  return null
}

/** True when the whole visit falls inside the clinician's working hours for that date. */
export function isWithinShift(clinician, date, time, duration) {
  if (!clinician.shiftDays.includes(weekdayNumber(date))) return false
  const start = toMinutes(time)
  const end = start + duration
  const shiftStart = toMinutes(clinician.shiftStart)
  const shiftEnd = toMinutes(clinician.shiftEnd)
  if (shiftEnd <= shiftStart) return false // overnight shifts are not bookable in the demo
  return start >= shiftStart && end <= shiftEnd
}

/** Free start times (every 30 min) for a clinician on a date. */
export function openSlots(appointments, clinician, date, duration = SLOT_MINUTES) {
  if (!clinician || clinician.status !== 'active' || clinician.onLeave) return []
  const slots = []
  const first = toMinutes(clinician.shiftStart)
  const last = toMinutes(clinician.shiftEnd) - duration
  for (let m = first; m <= last; m += SLOT_MINUTES) {
    const time = toHhmm(m)
    if (!isWithinShift(clinician, date, time, duration)) continue
    const clash = findConflict(appointments, { id: null, doctorId: clinician.id, patientId: null, date, time, duration })
    if (!clash) slots.push(time)
  }
  return slots
}

/** Minutes a checked-in patient has been waiting, at the demo clock time. */
export const waitMinutes = (appointment) =>
  appointment.checkedInAt ? Math.max(0, toMinutes(DEMO_NOW_TIME) - toMinutes(appointment.checkedInAt)) : 0

/** Doctors see only their own visits; every other role sees all. */
export function scopeAppointments(appointments, user) {
  if (user?.role === 'doctor') return appointments.filter((a) => a.doctorId === user.staffId)
  return appointments
}
