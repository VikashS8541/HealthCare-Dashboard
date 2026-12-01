import { describe, expect, it } from 'vitest'
import { appointmentSummary, monthsBetween, outstandingAging, registrationsByMonth, revenueByMonth } from './reportStats'

const invoice = (id, dueDate, price, paid = 0, issueDate = '2026-11-01') => ({
  id,
  issueDate,
  dueDate,
  voided: false,
  items: [{ id: '1', description: 'x', quantity: 1, unitPrice: price }],
  payments: paid ? [{ id: `p-${id}`, date: '2026-11-20', amount: paid, method: 'card' }] : [],
})

describe('monthsBetween', () => {
  it('lists each month once, including the end month', () => {
    expect(monthsBetween('2026-09-15', '2026-12-01')).toEqual(['2026-09', '2026-10', '2026-11', '2026-12'])
  })
})

describe('report calculations', () => {
  it('counts registrations per month in the range', () => {
    const rows = registrationsByMonth([{ registeredAt: '2026-10-03' }, { registeredAt: '2026-10-20' }, { registeredAt: '2026-11-02' }, { registeredAt: '2025-01-01' }], '2026-10-01', '2026-11-30')
    expect(rows.map((r) => r.registrations)).toEqual([2, 1])
  })

  it('summarises appointments by status and completion rate', () => {
    const list = [
      { date: '2026-11-02', status: 'completed' },
      { date: '2026-11-03', status: 'completed' },
      { date: '2026-11-04', status: 'cancelled' },
      { date: '2026-11-05', status: 'no_show' },
      { date: '2026-10-01', status: 'completed' },
    ]
    const summary = appointmentSummary(list, '2026-11-01', '2026-11-30')
    expect(summary).toMatchObject({ total: 4, completed: 2, lost: 2, completionRate: 50 })
    expect(summary.byStatus).toEqual({ completed: 2, cancelled: 1, no_show: 1 })
  })

  it('splits billed and collected by month', () => {
    const rows = revenueByMonth([invoice('A', '2026-11-15', 100, 60), invoice('B', '2026-12-15', 50, 0, '2026-12-01')], '2026-11-01', '2026-12-31')
    expect(rows).toEqual([
      expect.objectContaining({ key: '2026-11', billed: 100, collected: 60 }),
      expect.objectContaining({ key: '2026-12', billed: 50, collected: 0 }),
    ])
  })

  it('buckets open balances by lateness', () => {
    const rows = outstandingAging(
      [invoice('A', '2026-12-10', 100), invoice('B', '2026-11-20', 80, 30), invoice('C', '2026-10-10', 40), invoice('D', '2026-08-01', 25), invoice('E', '2026-11-01', 10, 10)],
      '2026-11-30',
    )
    expect(rows.map((r) => [r.key, r.count, r.amount])).toEqual([
      ['current', 1, 100],
      ['1-30', 1, 50],
      ['31-60', 1, 40],
      ['61+', 1, 25],
    ])
  })
})
