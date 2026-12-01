import { CLINICIAN_ROLES } from '@/constants/status'
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { daysBetween, formatDate, weekdayNumber } from '@/utils/date'
import { toMinutes } from '@/utils/time'

export const isClinician = (member) => CLINICIAN_ROLES.includes(member.role)
export const isDoctor = (member) => member.role === 'Physician'

/** Is this person working at `time` on `date`? Handles overnight shifts. */
export function isOnShift(member, date = DEMO_TODAY, time = DEMO_NOW_TIME) {
  if (member.status !== 'active' || member.onLeave) return false
  const day = weekdayNumber(date)
  const now = toMinutes(time)
  const start = toMinutes(member.shiftStart)
  const end = toMinutes(member.shiftEnd)
  if (end > start) return member.shiftDays.includes(day) && now >= start && now < end
  // Overnight: evening part belongs to today's shift, morning part to yesterday's.
  const yesterday = (day + 6) % 7
  return (member.shiftDays.includes(day) && now >= start) || (member.shiftDays.includes(yesterday) && now < end)
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** [1,2,3,4] -> "Mon to Thu"; [1,3,5] -> "Mon, Wed, Fri"; all days -> "Daily". */
export function formatShiftDays(days) {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 7) return 'Daily'
  const consecutive = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1)
  if (sorted.length > 2 && consecutive) return `${DAY_NAMES[sorted[0]]} to ${DAY_NAMES[sorted[sorted.length - 1]]}`
  return sorted.map((d) => DAY_NAMES[d]).join(', ')
}

export const formatShift = (member) => `${formatShiftDays(member.shiftDays)}, ${member.shiftStart} to ${member.shiftEnd}`

/**
 * Licence badge text + tone.
 * Within 60 days: danger "Expires ..."; within 120 days: warning "Renewal due ..."; otherwise success.
 */
export function licenceStatus(member, on = DEMO_TODAY) {
  if (!member.licenceExpiry) return { label: 'Not required', tone: 'neutral', expiring: false }
  const days = daysBetween(member.licenceExpiry, on)
  if (days < 0) return { label: `Expired ${formatDate(member.licenceExpiry)}`, tone: 'danger', expiring: true }
  if (days <= 60) return { label: `Expires ${formatDate(member.licenceExpiry)}`, tone: 'danger', expiring: true }
  if (days <= 120) return { label: `Renewal due ${formatDate(member.licenceExpiry, 'MMM yyyy')}`, tone: 'warning', expiring: false }
  return { label: `Valid to ${formatDate(member.licenceExpiry, 'MMM yyyy')}`, tone: 'success', expiring: false }
}

/** Roster summary for a department card. */
export function departmentRoster(department, staff) {
  const members = staff.filter((s) => s.departmentId === department.id && s.status === 'active')
  const onShift = members.filter((s) => isOnShift(s)).length
  const onLeave = members.filter((s) => s.onLeave).length
  // A department with nobody covering right now is flagged; leave is flagged separately.
  let state = { label: 'Fully rostered', tone: 'success' }
  if (onLeave > 0) state = { label: `${onLeave} on leave`, tone: 'warning' }
  else if (members.length > 0 && onShift === 0) state = { label: 'Off shift now', tone: 'neutral' }
  return { total: members.length, onShift, onLeave, state }
}
