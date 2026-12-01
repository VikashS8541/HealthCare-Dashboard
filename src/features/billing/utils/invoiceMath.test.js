import { describe, expect, it } from 'vitest'
import { amountPaid, balanceDue, invoiceStatus, invoiceTotal, nextInvoiceId } from './invoiceMath'

const invoice = (overrides = {}) => ({
  id: 'INV-20001',
  dueDate: '2026-12-15',
  voided: false,
  items: [
    { id: '1', description: 'Consult', quantity: 2, unitPrice: 50.25 },
    { id: '2', description: 'Lab', quantity: 1, unitPrice: 10 },
  ],
  payments: [],
  ...overrides,
})

describe('invoice maths', () => {
  it('totals line items without floating point drift', () => {
    expect(invoiceTotal(invoice())).toBe(110.5)
    expect(invoiceTotal(invoice({ items: [{ id: '1', description: 'x', quantity: 3, unitPrice: 0.1 }] }))).toBe(0.3)
  })

  it('computes paid amount and balance', () => {
    const inv = invoice({ payments: [{ id: 'p', date: '2026-11-30', amount: 40, method: 'card' }] })
    expect(amountPaid(inv)).toBe(40)
    expect(balanceDue(inv)).toBe(70.5)
  })

  it('never reports a negative balance and treats void as owing nothing', () => {
    expect(balanceDue(invoice({ payments: [{ id: 'p', date: '2026-11-30', amount: 500, method: 'card' }] }))).toBe(0)
    expect(balanceDue(invoice({ voided: true }))).toBe(0)
  })
})

describe('invoiceStatus', () => {
  const today = '2026-11-30'
  it('is pending when nothing is paid and not yet due', () => {
    expect(invoiceStatus(invoice(), today)).toBe('pending')
  })
  it('is partially paid after a part payment', () => {
    expect(invoiceStatus(invoice({ payments: [{ id: 'p', date: today, amount: 10, method: 'cash' }] }), today)).toBe('partially_paid')
  })
  it('is paid once the balance is zero', () => {
    expect(invoiceStatus(invoice({ payments: [{ id: 'p', date: today, amount: 110.5, method: 'cash' }] }), today)).toBe('paid')
  })
  it('is overdue when past due with a balance', () => {
    expect(invoiceStatus(invoice({ dueDate: '2026-11-01' }), today)).toBe('overdue')
  })
  it('treats a zero-value invoice as paid and a voided one as void', () => {
    expect(invoiceStatus(invoice({ items: [{ id: '1', description: 'x', quantity: 1, unitPrice: 0 }] }), today)).toBe('paid')
    expect(invoiceStatus(invoice({ voided: true }), today)).toBe('void')
  })
})

describe('nextInvoiceId', () => {
  it('continues from the highest number', () => {
    expect(nextInvoiceId([{ id: 'INV-20418' }, { id: 'INV-19001' }])).toBe('INV-20419')
  })
  it('starts at 20001 for an empty list', () => {
    expect(nextInvoiceId([])).toBe('INV-20001')
  })
})
