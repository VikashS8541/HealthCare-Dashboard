// Report calculations. Every report reads the same appointments / invoices / patients
// lists, filtered by one date range, so the numbers always agree with each other.
import { addDaysIso, daysBetween, formatDate, isInRange, monthKey } from '@/utils/date'
import { round2 } from '@/utils/format'
import { balanceDue, invoiceTotal } from '@/features/billing/utils/invoiceMath'

/** Every month key (yyyy-MM) from `from` to `to`, inclusive. */
export function monthsBetween(from, to) {
  const months = []
  let cursor = `${monthKey(from)}-01`
  while (monthKey(cursor) <= monthKey(to)) {
    months.push(monthKey(cursor))
    cursor = addDaysIso(`${monthKey(cursor)}-28`, 4).slice(0, 8) + '01'
  }
  return months
}

const monthLabel = (key) => formatDate(`${key}-01`, 'MMM yyyy')

export function registrationsByMonth(patients, from, to) {
  const rows = monthsBetween(from, to).map((key) => ({ key, label: monthLabel(key), registrations: 0 }))
  patients.forEach((p) => {
    if (!isInRange(p.registeredAt, from, to)) return
    const row = rows.find((r) => r.key === monthKey(p.registeredAt))
    if (row) row.registrations += 1
  })
  return rows
}

export function appointmentSummary(appointments, from, to) {
  const inRange = appointments.filter((a) => isInRange(a.date, from, to))
  const byStatus = {}
  inRange.forEach((a) => {
    byStatus[a.status] = (byStatus[a.status] ?? 0) + 1
  })
  const total = inRange.length
  const completed = byStatus.completed ?? 0
  const lost = (byStatus.cancelled ?? 0) + (byStatus.no_show ?? 0)
  return { inRange, byStatus, total, completed, lost, completionRate: total === 0 ? 0 : Math.round((completed / total) * 100) }
}

export function doctorPerformance(appointments, staff, from, to) {
  const inRange = appointments.filter((a) => isInRange(a.date, from, to))
  return staff
    .filter((s) => s.role === 'Physician' || s.role === 'Lab supervisor')
    .map((doctor) => {
      const mine = inRange.filter((a) => a.doctorId === doctor.id)
      const completed = mine.filter((a) => a.status === 'completed').length
      const cancelled = mine.filter((a) => a.status === 'cancelled').length
      const noShow = mine.filter((a) => a.status === 'no_show').length
      return {
        id: doctor.id,
        name: doctor.name,
        total: mine.length,
        completed,
        cancelled,
        noShow,
        completionRate: mine.length === 0 ? 0 : Math.round((completed / mine.length) * 100),
      }
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.completed - a.completed)
}

/** Department visit counts plus billed revenue (invoices issued in range). */
export function departmentStats(appointments, invoices, staffById, departmentById, patientById, from, to) {
  const rows = new Map()
  const row = (id) => {
    if (!rows.has(id)) rows.set(id, { id, name: departmentById.get(id)?.name ?? id, visits: 0, completed: 0, billed: 0 })
    return rows.get(id)
  }
  const appointmentById = new Map(appointments.map((a) => [a.id, a]))
  appointments
    .filter((a) => isInRange(a.date, from, to) && a.status !== 'cancelled')
    .forEach((a) => {
      const departmentId = staffById.get(a.doctorId)?.departmentId
      if (!departmentId) return
      const r = row(departmentId)
      r.visits += 1
      if (a.status === 'completed') r.completed += 1
    })
  invoices
    .filter((i) => !i.voided && isInRange(i.issueDate, from, to))
    .forEach((i) => {
      const appointment = appointmentById.get(i.appointmentId)
      const departmentId = appointment ? staffById.get(appointment.doctorId)?.departmentId : patientById.get(i.patientId)?.departmentId
      if (departmentId) row(departmentId).billed += invoiceTotal(i)
    })
  return [...rows.values()].map((r) => ({ ...r, billed: round2(r.billed) })).sort((a, b) => b.visits - a.visits)
}

/** Billed (by issue date) and collected (by payment date) per month. */
export function revenueByMonth(invoices, from, to) {
  const rows = monthsBetween(from, to).map((key) => ({ key, label: monthLabel(key), billed: 0, collected: 0 }))
  invoices
    .filter((i) => !i.voided)
    .forEach((invoice) => {
      const billed = rows.find((r) => r.key === monthKey(invoice.issueDate))
      if (billed && isInRange(invoice.issueDate, from, to)) billed.billed += invoiceTotal(invoice)
      invoice.payments.forEach((p) => {
        const collected = rows.find((r) => r.key === monthKey(p.date))
        if (collected && isInRange(p.date, from, to)) collected.collected += p.amount
      })
    })
  return rows.map((r) => ({ ...r, billed: Math.round(r.billed), collected: Math.round(r.collected) }))
}

const BUCKETS = [
  { key: 'current', label: 'Not yet due', test: (d) => d <= 0 },
  { key: '1-30', label: '1-30 days overdue', test: (d) => d >= 1 && d <= 30 },
  { key: '31-60', label: '31-60 days overdue', test: (d) => d >= 31 && d <= 60 },
  { key: '61+', label: '61+ days overdue', test: (d) => d > 60 },
]

/** Open balances grouped by how late they are, as of `asOf`. */
export function outstandingAging(invoices, asOf) {
  const rows = BUCKETS.map((b) => ({ key: b.key, label: b.label, count: 0, amount: 0 }))
  invoices
    .filter((i) => !i.voided && balanceDue(i) > 0)
    .forEach((i) => {
      const lateBy = daysBetween(asOf, i.dueDate)
      const index = BUCKETS.findIndex((b) => b.test(lateBy))
      rows[index].count += 1
      rows[index].amount += balanceDue(i)
    })
  return rows.map((r) => ({ ...r, amount: round2(r.amount) }))
}
