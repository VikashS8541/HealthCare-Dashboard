import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'

/** Appointment counts for one doctor, from the shared appointment list. */
export function doctorAppointmentStats(appointments, doctorId) {
  const mine = appointments.filter((a) => a.doctorId === doctorId)
  const upcoming = mine.filter(
    (a) =>
      ['scheduled', 'confirmed', 'checked_in'].includes(a.status) &&
      (a.date > DEMO_TODAY || (a.date === DEMO_TODAY && a.time >= DEMO_NOW_TIME)),
  )
  return {
    today: mine.filter((a) => a.date === DEMO_TODAY && a.status !== 'cancelled').length,
    completed: mine.filter((a) => a.status === 'completed').length,
    cancelled: mine.filter((a) => a.status === 'cancelled' || a.status === 'no_show').length,
    upcoming: upcoming.length,
    nextUp: upcoming.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6),
  }
}

export function doctorAvailability(doctor, isOnShift) {
  if (doctor.status !== 'active') return { label: 'Inactive', tone: 'neutral' }
  if (doctor.onLeave) return { label: 'On leave', tone: 'warning' }
  if (isOnShift(doctor)) return { label: 'Available now', tone: 'success' }
  return { label: 'Off shift', tone: 'neutral' }
}
