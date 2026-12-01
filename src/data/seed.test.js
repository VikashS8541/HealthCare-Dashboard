import { describe, expect, it } from 'vitest'
import { DEMO_TODAY } from '@/constants/demo'
import { invoiceStatus } from '@/features/billing/utils/invoiceMath'
import { timesOverlap } from '@/utils/time'
import { getSeed } from './index'

describe('seed data', () => {
  const seed = getSeed()

  it('is internally consistent', () => {
    const patientIds = new Set(seed.patients.map((p) => p.id))
    const staffIds = new Set(seed.staff.map((s) => s.id))
    expect(seed.appointments.every((a) => patientIds.has(a.patientId) && staffIds.has(a.doctorId))).toBe(true)
    expect(seed.invoices.every((i) => patientIds.has(i.patientId))).toBe(true)
    expect(new Set(seed.invoices.map((i) => i.id)).size).toBe(seed.invoices.length)
  })

  it('never double-books a clinician', () => {
    const active = seed.appointments.filter((a) => a.status !== 'cancelled')
    const byKey = Map.groupBy(active, (a) => `${a.date}|${a.doctorId}`)
    for (const list of byKey.values()) {
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          expect(timesOverlap(list[i].time, list[i].duration, list[j].time, list[j].duration)).toBe(false)
        }
      }
    }
  })

  it('has the design visits today and the design invoice states', () => {
    const todays = seed.appointments.filter((a) => a.date === DEMO_TODAY)
    expect(todays.length).toBeGreaterThanOrEqual(8)
    const byId = Object.fromEntries(seed.invoices.map((i) => [i.id, i]))
    expect(invoiceStatus(byId['INV-20402'])).toBe('overdue')
    expect(invoiceStatus(byId['INV-20418'])).toBe('paid')
    expect(byId['INV-20407'].claimStatus).toBe('rejected')
  })
})
