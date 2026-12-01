// Pure functions that turn the demo dataset into dashboard numbers.
// Nothing here is hardcoded: change the data and every figure changes with it.
import { DEMO_NOW_TIME, DEMO_TODAY } from '@/constants/demo'
import { balanceDue } from '@/features/billing/utils/invoiceMath'
import { isOnShift } from '@/features/staff/utils/staffUtils'
import { addDaysIso, daysBetween, formatDate, monthKey, weekDates } from '@/utils/date'
import { percent } from '@/utils/format'
import { toMinutes } from '@/utils/time'

const notCancelled = (a) => a.status !== 'cancelled' && a.status !== 'no_show'
const UPCOMING = ['scheduled', 'confirmed', 'checked_in']

export function todayVisits(appointments, today = DEMO_TODAY) {
  const visits = appointments.filter((a) => a.date === today && notCancelled(a))
  const seen = visits.filter((a) => a.status === 'completed' || a.status === 'in_consultation').length
  const upcoming = visits.filter((a) => UPCOMING.includes(a.status)).length
  return { total: visits.length, seen, upcoming, pct: percent(seen, visits.length), visits }
}

export function staffOnShift(staff) {
  const active = staff.filter((s) => s.status === 'active')
  const present = active.filter((s) => isOnShift(s)).length
  const onLeave = active.filter((s) => s.onLeave).length
  return { total: active.length, present, onLeave, pct: percent(present, present + onLeave) }
}

export function billingSummary(invoices, today = DEMO_TODAY) {
  const live = invoices.filter((i) => !i.voided)
  const month = monthKey(today)
  const collected = live.reduce(
    (sum, i) => sum + i.payments.filter((p) => monthKey(p.date) === month).reduce((s, p) => s + p.amount, 0),
    0,
  )
  const outstanding = live.reduce((sum, i) => sum + balanceDue(i), 0)
  const open = live.filter((i) => balanceDue(i) > 0)
  const overdue30 = open.filter((i) => daysBetween(today, i.dueDate) >= 30)
  return {
    collected,
    outstanding,
    openCount: open.length,
    pct: percent(collected, collected + outstanding),
    overdue30Count: overdue30.length,
    overdue30Total: overdue30.reduce((sum, i) => sum + balanceDue(i), 0),
  }
}

export function accessSummary(requests) {
  const approved = requests.filter((r) => r.status === 'approved').length
  const pending = requests.filter((r) => r.status === 'pending').length
  return { approved, pending, pct: percent(approved, approved + pending) }
}

/** Booked visits per day for the Monday-Sunday week of `today`, compared with the week before. */
export function weeklyTrend(appointments, today = DEMO_TODAY) {
  const days = weekDates(today)
  const previous = weekDates(addDaysIso(today, -7))
  const countFor = (date) => appointments.filter((a) => a.date === date && notCancelled(a)).length
  const series = days.map((date) => ({ date, label: formatDate(date, 'EEE'), visits: countFor(date) }))
  const total = series.reduce((sum, d) => sum + d.visits, 0)
  const lastWeek = previous.reduce((sum, d) => sum + countFor(d), 0)
  const inWeek = appointments.filter((a) => days.includes(a.date) && notCancelled(a))
  const completed = inWeek.filter((a) => a.status === 'completed').length
  const peak = series.reduce((best, d) => (d.visits > best.visits ? d : best), series[0])
  return { series, total, lastWeek, delta: total - lastWeek, completed, upcoming: total - completed, peak }
}

/** Insurance vs self-pay collections for the last `weeks` weeks (weeks start on Monday). */
export function collectionsByWeek(invoices, weeks = 8, today = DEMO_TODAY) {
  const currentWeekStart = weekDates(today)[0]
  const starts = Array.from({ length: weeks }, (_, i) => addDaysIso(currentWeekStart, (i - weeks + 1) * 7))
  const rows = starts.map((start) => ({ start, label: formatDate(start, 'd MMM'), insurance: 0, selfPay: 0 }))
  invoices
    .filter((i) => !i.voided)
    .forEach((invoice) =>
      invoice.payments.forEach((p) => {
        const row = rows.find((r) => p.date >= r.start && p.date <= addDaysIso(r.start, 6))
        if (!row) return
        if (invoice.payerType === 'insurance' || p.method === 'insurance') row.insurance += p.amount
        else row.selfPay += p.amount
      }),
    )
  return rows.map((r) => ({ ...r, insurance: Math.round(r.insurance), selfPay: Math.round(r.selfPay) }))
}

/** Visits this month per department (largest first) and change vs the previous month. */
export function visitsByDepartment(appointments, staffById, departmentById, today = DEMO_TODAY) {
  const month = monthKey(today)
  const prevMonth = monthKey(addDaysIso(`${month}-01`, -1))
  const counts = new Map()
  let previousTotal = 0
  appointments.filter(notCancelled).forEach((a) => {
    const departmentId = staffById.get(a.doctorId)?.departmentId
    if (!departmentId) return
    if (monthKey(a.date) === month) counts.set(departmentId, (counts.get(departmentId) ?? 0) + 1)
    else if (monthKey(a.date) === prevMonth) previousTotal += 1
  })
  const rows = [...counts.entries()]
    .map(([id, visits]) => ({ id, name: departmentById.get(id)?.name ?? id, visits }))
    .sort((a, b) => b.visits - a.visits)
  const total = rows.reduce((sum, r) => sum + r.visits, 0)
  const change = previousTotal === 0 ? null : Math.round(((total - previousTotal) / previousTotal) * 1000) / 10
  return { rows, total, change }
}

/** Appointments happening right now (used for "rooms in use" and consultation counts). */
export function inProgress(appointments, today = DEMO_TODAY, now = DEMO_NOW_TIME) {
  const nowMinutes = toMinutes(now)
  return appointments.filter(
    (a) =>
      a.date === today &&
      a.status === 'in_consultation' &&
      toMinutes(a.time) <= nowMinutes &&
      nowMinutes < toMinutes(a.time) + a.duration + 60,
  )
}
