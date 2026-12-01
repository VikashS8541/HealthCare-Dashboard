import { describe, expect, it } from 'vitest'
import { getSeed } from '@/data'
import { billingSummary, todayVisits, visitsByDepartment, weeklyTrend } from './stats'

const appt = (date, status, extra = {}) => ({ id: `${date}-${status}-${Math.random()}`, date, status, time: '09:00', doctorId: 'd1', ...extra })

describe('demo data is plausible', () => {
  it('has a believable month-on-month change for department visits', () => {
    const { appointments, staff, departments } = getSeed()
    const { change } = visitsByDepartment(appointments, new Map(staff.map((s) => [s.id, s])), new Map(departments.map((d) => [d.id, d])), '2026-11-30')
    expect(Math.abs(change)).toBeLessThan(50)
  })
})

describe('dashboard stats come from the data', () => {
  it('counts today visits and splits seen vs upcoming', () => {
    const list = [appt('2026-11-30', 'completed'), appt('2026-11-30', 'in_consultation'), appt('2026-11-30', 'confirmed'), appt('2026-11-30', 'cancelled'), appt('2026-11-29', 'completed')]
    expect(todayVisits(list, '2026-11-30')).toMatchObject({ total: 3, seen: 2, upcoming: 1, pct: 67 })
  })

  it('compares this week with last week', () => {
    // 2026-11-30 is a Monday: this week is 30 Nov - 6 Dec, last week 23-29 Nov.
    const list = [appt('2026-11-30', 'confirmed'), appt('2026-12-01', 'confirmed'), appt('2026-12-01', 'confirmed'), appt('2026-11-24', 'completed'), appt('2026-12-02', 'cancelled')]
    const trend = weeklyTrend(list, '2026-11-30')
    expect(trend).toMatchObject({ total: 3, lastWeek: 1, delta: 2, completed: 0, upcoming: 3 })
    expect(trend.peak.date).toBe('2026-12-01')
  })

  it('summarises billing for the month', () => {
    const inv = (price, payments, due = '2026-12-20') => ({ id: 'x', dueDate: due, voided: false, items: [{ id: '1', description: 'x', quantity: 1, unitPrice: price }], payments })
    const summary = billingSummary(
      [
        inv(100, [{ id: 'p1', date: '2026-11-10', amount: 100, method: 'card' }]),
        inv(200, [{ id: 'p2', date: '2026-10-10', amount: 50, method: 'card' }], '2026-10-20'),
        { ...inv(999, []), voided: true },
      ],
      '2026-11-30',
    )
    expect(summary).toMatchObject({ collected: 100, outstanding: 150, openCount: 1, overdue30Count: 1, overdue30Total: 150 })
  })
})
