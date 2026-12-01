import { z } from 'zod'
import { formatShift } from '@/features/staff/utils/staffUtils'
import { formatDate } from '@/utils/date'
import { toHhmm, toMinutes } from '@/utils/time'
import { findConflict, isWithinShift } from './scheduling'

/**
 * Validation for booking, editing and rescheduling.
 * Built per render because the conflict check needs the current appointments.
 * (A real backend must repeat these checks: the browser can be bypassed.)
 */
export function buildAppointmentSchema({ appointments, staffById, patientById, editing = null, today }) {
  return z
    .object({
      patientId: z.string().min(1, 'Select a patient'),
      doctorId: z.string().min(1, 'Select a clinician'),
      date: z.string().min(1, 'Choose a date'),
      time: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a time'),
      duration: z.coerce.number().int().min(15, 'Minimum 15 minutes').max(120, 'Maximum 120 minutes'),
      reason: z.string().trim().min(3, 'Describe the reason for the visit').max(120, 'Keep it under 120 characters'),
      notes: z.string().max(500, 'Keep notes under 500 characters').optional(),
    })
    .superRefine((value, ctx) => {
      if (!value.doctorId || !value.date || !/^\d{2}:\d{2}$/.test(value.time)) return
      const clinician = staffById.get(value.doctorId)
      if (!clinician) return

      const dateChanged = !editing || editing.date !== value.date
      if (dateChanged && value.date < today) {
        ctx.addIssue({ code: 'custom', path: ['date'], message: 'Choose today or a later date' })
        return
      }
      if (clinician.onLeave || clinician.status !== 'active') {
        ctx.addIssue({ code: 'custom', path: ['doctorId'], message: `${clinician.name} is not available for bookings` })
        return
      }
      if (!isWithinShift(clinician, value.date, value.time, value.duration)) {
        ctx.addIssue({
          code: 'custom',
          path: ['time'],
          message: `${clinician.name} works ${formatShift(clinician)}. The visit must fit inside those hours.`,
        })
        return
      }

      const conflict = findConflict(appointments, { id: editing?.id ?? null, ...value, duration: Number(value.duration) })
      if (conflict) {
        const other = conflict.appointment
        const end = toHhmm(toMinutes(other.time) + other.duration)
        const subject = conflict.reason === 'clinician' ? `${clinician.name} is already booked` : `${patientById.get(value.patientId)?.name ?? 'This patient'} already has a visit`
        ctx.addIssue({
          code: 'custom',
          path: ['time'],
          message: `${subject} from ${other.time} to ${end} on ${formatDate(value.date)}.`,
        })
      }
    })
}
